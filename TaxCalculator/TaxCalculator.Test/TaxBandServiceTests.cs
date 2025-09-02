using Microsoft.Extensions.Logging;
using Moq;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TaxCalculator.Core.DTOs;
using TaxCalculator.Core.Models;
using TaxCalculator.Core.Repository.Interface;
using TaxCalculator.Core.Services;
using TaxCalculator.Core.Services.Interface;

namespace TaxCalculator.Test
{
    public class TaxBandServiceTests
    {
        private sealed class TestableTaxBandService : TaxBandService
        {
            private readonly List<TaxBand> _store;

            public TestableTaxBandService(
                ILogger<TaxBandService> logger,
                IUnitOfWork uow,
                IRepository<TaxBand> repo,
                IBandSetValidator validator,
                List<TaxBand> backingStore)
                : base(logger, uow, repo, validator)
            {
                _store = backingStore;
            }

            public override IQueryable<TaxBand> Query() => _store.AsQueryable();
            public override Task<IEnumerable<TaxBand>> GetAllAsync() =>
                Task.FromResult<IEnumerable<TaxBand>>(_store.ToList());
        }

        // --- Helpers ------------------------------------------------------------

        private static TaxBand Band(Guid? id, string name, int lower, int? upper, int rate, bool active = true) =>
            new TaxBand
            {
                Id = id ?? Guid.NewGuid(),
                Name = name,
                LowerLimit = lower,
                UpperLimit = upper,
                RatePercent = rate,
                IsActive = active
            };

        private static UpsertBandSetEntry Entry(Guid? id, string name, int lower, int? upper, int rate, bool active = true) =>
            new UpsertBandSetEntry(id, name, lower, upper, rate, active);

        private static UpsertBandSetDto Set(params UpsertBandSetEntry[] entries) =>
            new UpsertBandSetDto(entries.ToList());

        private (TestableTaxBandService svc, List<TaxBand> store, Mock<IRepository<TaxBand>> repo, Mock<IUnitOfWork> uow,
                 Mock<IBandSetValidator> validator,
                 Mock<ILogger<TaxBandService>> logger)
            BuildHarness(IEnumerable<TaxBand>? seed = null)
        {
            var store = seed?.ToList() ?? new List<TaxBand>();

            var repo = new Mock<IRepository<TaxBand>>(MockBehavior.Strict);
            var uow = new Mock<IUnitOfWork>(MockBehavior.Strict);
            var validator = new Mock<IBandSetValidator>(MockBehavior.Strict);
            var logger = new Mock<ILogger<TaxBandService>>();

            // Service<T> pulls this in its ctor:
            uow.Setup(x => x.GetRepository<TaxBand>()).Returns(repo.Object);

            // SaveChanges for ReplaceAllAsync
            uow.Setup(x => x.SaveChangesAsync())
               .ReturnsAsync(1);

            // Mutating repo ops used by TaxBandService
            repo.Setup(r => r.Add(It.IsAny<TaxBand>()))
                .Callback<TaxBand>(b =>
                {
                    if (b.Id == Guid.Empty) b.Id = Guid.NewGuid();
                    store.Add(b);
                });

            repo.Setup(r => r.Update(It.IsAny<TaxBand>()))
                .Callback<TaxBand>(b =>
                {
                    var idx = store.FindIndex(x => x.Id == b.Id);
                    if (idx >= 0) store[idx] = b;
                });

            repo.Setup(r => r.Remove(It.IsAny<TaxBand>()))
                .Callback<TaxBand>(b => store.RemoveAll(x => x.Id == b.Id));

            // Query() on repo is not used directly by service (we override Query),
            // but it's fine to provide a fallback:
            repo.Setup(r => r.Query()).Returns(() => store.AsQueryable());

            // External validator passes by default
            validator.Setup(v => v.Validate(It.IsAny<IReadOnlyList<TaxBand>>()));

            var svc = new TestableTaxBandService(logger.Object, uow.Object, repo.Object, validator.Object, store);
            return (svc, store, repo, uow, validator, logger);
        }

        // --- Tests --------------------------------------------------------------

        [Fact]
        public void GetAllTaxBand_Returns_From_Overridden_Query()
        {
            var seed = new[]
            {
                Band(Guid.NewGuid(), "Band A", 0, 10000, 7),
                Band(Guid.NewGuid(), "Band B", 10001, 20000, 11)
            };
            var (svc, _, _, _, _, _) = BuildHarness(seed);

            var all = svc.GetAllTaxBand();

            Assert.Equal(2, all.Count);
            Assert.Contains(all, b => b.Name == "Band A");
            Assert.Contains(all, b => b.Name == "Band B");
        }

        [Fact]
        public async Task ReplaceAllAsync_NewSet_AddsAll_Validates_Saves_AndReturnsSorted()
        {
            var (svc, store, repo, uow, validator, _) = BuildHarness();

            var dto = Set(
                Entry(null, "A", 0, 10000, 7),
                Entry(null, "B", 10001, 25000, 12),
                Entry(null, "C", 25001, null, 20)
            );

            var result = await svc.ReplaceAllAsync(dto);

            validator.Verify(v => v.Validate(It.Is<IReadOnlyList<TaxBand>>(x => x.Count == 3)), Times.Once);
            repo.Verify(r => r.Add(It.IsAny<TaxBand>()), Times.Exactly(3));
            repo.Verify(r => r.Update(It.IsAny<TaxBand>()), Times.Never);
            repo.Verify(r => r.Remove(It.IsAny<TaxBand>()), Times.Never);
            uow.Verify(x => x.SaveChangesAsync(), Times.Once);

            Assert.True(!result.HasError);
            Assert.Equal(new[] { 0, 10001, 25001 }, result.Data!.Select(b => b.LowerLimit));
            Assert.Equal(3, store.Count);
        }

        [Fact]
        public async Task ReplaceAllAsync_Mixed_UpdateAdd_NoObsoleteRemoval_WhenIdsRemain()
        {
            var b1 = Band(Guid.NewGuid(), "Old A", 0, 10000, 5);
            var b2 = Band(Guid.NewGuid(), "Old B", 10001, null, 15);
            var (svc, _, repo, _, validator, _) = BuildHarness(new[] { b1, b2 });

            var dto = Set(
                Entry(b1.Id, "A", 0, 12000, 7),           
                Entry(b2.Id, "B", 12001, 20000, 12),      
                Entry(null, "C", 20001, null, 20)         
            );

            var result = await svc.ReplaceAllAsync(dto);

            validator.Verify(v => v.Validate(It.Is<IReadOnlyList<TaxBand>>(x => x.Count == 3)), Times.Once);

            repo.Verify(r => r.Update(It.Is<TaxBand>(x => x.Id == b1.Id && x.Name == "A" && x.RatePercent == 7)), Times.Once);
            repo.Verify(r => r.Update(It.Is<TaxBand>(x => x.Id == b2.Id && x.UpperLimit == 20000 && x.RatePercent == 12)), Times.Once);
            repo.Verify(r => r.Add(It.Is<TaxBand>(x => x.Name == "C" && x.UpperLimit == null && x.RatePercent == 20)), Times.Once);

            repo.Verify(r => r.Remove(It.IsAny<TaxBand>()), Times.Never);

            Assert.True(!result.HasError);
            Assert.Equal(new[] { 0, 12001, 20001 }, result.Data!.Select(b => b.LowerLimit));
        }

        [Fact]
        public async Task ReplaceAllAsync_Removes_Obsolete_Bands()
        {
            var old1 = Band(Guid.NewGuid(), "Old A", 0, 10000, 5);
            var old2 = Band(Guid.NewGuid(), "Old B", 10001, 20000, 10);
            var old3 = Band(Guid.NewGuid(), "Old C", 20001, null, 20);
            var (svc, _, repo, _, _, _) = BuildHarness(new[] { old1, old2, old3 });

            var dto = Set(
                Entry(old1.Id, "A", 0, 15000, 7),  
                Entry(null, "B", 15001, null, 18)  
            );

            var result = await svc.ReplaceAllAsync(dto);

            repo.Verify(r => r.Remove(It.Is<TaxBand>(x => x.Id == old2.Id)), Times.Once);
            repo.Verify(r => r.Remove(It.Is<TaxBand>(x => x.Id == old3.Id)), Times.Once);
            Assert.True(!result.HasError);
            Assert.Equal(2, result.Data!.Count);
        }

        [Fact]
        public async Task ReplaceAllAsync_EarlyCheck_Fails_On_Negative_Values()
        {
            var (svc, _, repo, uow, validator, _) = BuildHarness();

            var dto = Set(Entry(null, "A", -1, 10000, 7)); 

            var result = await svc.ReplaceAllAsync(dto);

            validator.Verify(v => v.Validate(It.IsAny<IReadOnlyList<TaxBand>>()), Times.Never);
            repo.Verify(r => r.Add(It.IsAny<TaxBand>()), Times.Never);
            repo.Verify(r => r.Update(It.IsAny<TaxBand>()), Times.Never);
            repo.Verify(r => r.Remove(It.IsAny<TaxBand>()), Times.Never);
            uow.Verify(x => x.SaveChangesAsync(), Times.Never);

            Assert.False(!result.HasError);
            Assert.Contains(result.ErrorMessages, e => e.Contains("non-negative", StringComparison.OrdinalIgnoreCase));
        }

        [Fact]
        public async Task ReplaceAllAsync_EarlyCheck_Fails_When_Upper_Not_Greater_Than_Lower()
        {
            var (svc, _, repo, uow, validator, _) = BuildHarness();

            var dto = Set(Entry(null, "A", 0, 0, 7)); // upper <= lower

            var result = await svc.ReplaceAllAsync(dto);

            validator.Verify(v => v.Validate(It.IsAny<IReadOnlyList<TaxBand>>()), Times.Never);
            repo.Verify(r => r.Add(It.IsAny<TaxBand>()), Times.Never);
            uow.Verify(x => x.SaveChangesAsync(), Times.Never);

            Assert.False(!result.HasError);
            Assert.Contains(result.ErrorMessages, e => e.Contains("Upper must be greater than lower", StringComparison.OrdinalIgnoreCase));
        }

        [Fact]
        public async Task ReplaceAllAsync_ExternalValidator_Throws_Error_Is_Logged_And_Surfaced()
        {
            var (svc, _, repo, uow, validator, logger) = BuildHarness();

            var dto = Set(
                Entry(null, "A", 0, 10000, 7),
                Entry(null, "B", 10001, null, 15)
            );

            validator.Reset();
            validator.Setup(v => v.Validate(It.IsAny<IReadOnlyList<TaxBand>>())).Throws(new InvalidOperationException("Bands overlap"));

            var result = await svc.ReplaceAllAsync(dto);

            repo.Verify(r => r.Add(It.IsAny<TaxBand>()), Times.Never);
            repo.Verify(r => r.Update(It.IsAny<TaxBand>()), Times.Never);
            repo.Verify(r => r.Remove(It.IsAny<TaxBand>()), Times.Never);
            uow.Verify(x => x.SaveChangesAsync(), Times.Never);

            Assert.False(!result.HasError);
            Assert.Contains(result.ErrorMessages, e => e.Contains("Bands overlap", StringComparison.OrdinalIgnoreCase));

            logger.VerifyLoggedErrorContains("Error replacing tax bands");
        }

        [Fact]
        public async Task ReplaceAllAsync_Return_Is_Sorted_By_LowerLimit()
        {
            var (svc, _, _, _, _, _) = BuildHarness();

            var dto = Set(
                Entry(null, "C", 20001, null, 20),
                Entry(null, "A", 0, 10000, 7),
                Entry(null, "B", 10001, 20000, 12)
            );

            var result = await svc.ReplaceAllAsync(dto);

            Assert.True(!result.HasError);
            Assert.Equal(new[] { "A", "B", "C" }, result.Data!.Select(b => b.Name).ToArray());
        }
    }

    // --- Minimal ILogger<T> verification helper for LogError ---
    internal static class LoggerVerifyExtensions
    {
        public static void VerifyLoggedErrorContains<T>(this Mock<ILogger<T>> logger, string text) =>
            logger.Verify(
                x => x.Log(
                    It.Is<LogLevel>(l => l == LogLevel.Error),
                    It.IsAny<EventId>(),
                    It.Is<It.IsAnyType>((state, _) => state!.ToString()!.Contains(text, StringComparison.OrdinalIgnoreCase)),
                    It.IsAny<Exception>(),
                    It.IsAny<Func<It.IsAnyType, Exception?, string>>()),
                Times.AtLeastOnce());
    }
}
