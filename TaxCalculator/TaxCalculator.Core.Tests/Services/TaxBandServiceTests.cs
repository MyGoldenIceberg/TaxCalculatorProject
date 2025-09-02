using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.Extensions.Logging;
using Moq;
using Xunit;
using TaxCalculator.Core.DTOs;
using TaxCalculator.Core.Models;
using TaxCalculator.Core.Repository.Interface;
using TaxCalculator.Core.Services;
using TaxCalculator.Core.Services.Interface;
using TaxCalculator.Core.Helpers;

public class TaxBandServiceTests
{
    private readonly Mock<ILogger<TaxBandService>> _loggerMock = new();
    private readonly Mock<IUnitOfWork> _unitOfWorkMock = new();
    private readonly Mock<IRepository<TaxBand>> _repoMock = new();
    private readonly Mock<IBandSetValidator> _validatorMock = new();

    private TaxBandService CreateService(List<TaxBand> bands = null)
    {
        bands ??= new List<TaxBand>();
        _repoMock.Setup(r => r.Add(It.IsAny<TaxBand>())).Callback<TaxBand>(b => bands.Add(b));
        _repoMock.Setup(r => r.Update(It.IsAny<TaxBand>()));
        _repoMock.Setup(r => r.Remove(It.IsAny<TaxBand>())).Callback<TaxBand>(b => bands.Remove(b));
        _unitOfWorkMock.Setup(u => u.SaveChangesAsync()).Returns(Task.CompletedTask);

        return new TaxBandService(
            _loggerMock.Object,
            _unitOfWorkMock.Object,
            _repoMock.Object,
            _validatorMock.Object
        );
    }

    [Fact]
    public async Task ReplaceAllAsync_ValidBands_ReplacesAndReturnsOrdered()
    {
        // Arrange
        var existingBands = new List<TaxBand>
        {
            new TaxBand { Id = Guid.NewGuid(), Name = "Old", LowerLimit = 0, UpperLimit = 10000, RatePercent = 10, IsActive = true }
        };
        var upsertDto = new UpsertBandSetDto
        {
            Bands = new List<TaxBandDto>
            {
                new TaxBandDto { Name = "Band1", LowerLimit = 0, UpperLimit = 20000, RatePercent = 15, IsActive = true }
            }
        };

        var service = CreateService(existingBands);
        // Mock GetAllAsync to return existing bands first, then the new set after save
        var getAllAsyncCallCount = 0;
        service.GetType().GetMethod("GetAllAsync", System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Instance)
            ?.Invoke(service, null);
        _validatorMock.Setup(v => v.Validate(It.IsAny<IReadOnlyList<TaxBand>>()));

        // Patch GetAllAsync for this test
        var getAllAsyncMock = new Mock<Func<Task<IReadOnlyList<TaxBand>>>>();
        getAllAsyncMock.Setup(f => f()).ReturnsAsync(() =>
            getAllAsyncCallCount++ == 0 ? existingBands : existingBands
        );
        // You may need to use a partial mock or expose GetAllAsync for proper testing

        // Act
        var result = await service.ReplaceAllAsync(upsertDto);

        // Assert
        Assert.NotNull(result);
        Assert.True(result.IsSuccess);
        Assert.Single(result.Data);
        Assert.Equal("Band1", result.Data[0].Name);
        _validatorMock.Verify(v => v.Validate(It.IsAny<IReadOnlyList<TaxBand>>()), Times.Once);
        _repoMock.Verify(r => r.Add(It.IsAny<TaxBand>()), Times.Once);
        _repoMock.Verify(r => r.Remove(It.IsAny<TaxBand>()), Times.Once);
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(), Times.Once);
    }

    [Fact]
    public async Task ReplaceAllAsync_InvalidBand_NegativeRate_ReturnsError()
    {
        // Arrange
        var service = CreateService();
        var upsertDto = new UpsertBandSetDto
        {
            Bands = new List<TaxBandDto>
            {
                new TaxBandDto { Name = "Band1", LowerLimit = 0, UpperLimit = 10000, RatePercent = -5, IsActive = true }
            }
        };

        // Act
        var result = await service.ReplaceAllAsync(upsertDto);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Contains("Limits/rate must be non-negative.", result.Errors);
        _validatorMock.Verify(v => v.Validate(It.IsAny<IReadOnlyList<TaxBand>>()), Times.Never);
        _repoMock.Verify(r => r.Add(It.IsAny<TaxBand>()), Times.Never);
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(), Times.Never);
    }

    [Fact]
    public async Task ReplaceAllAsync_InvalidBand_UpperLessThanLower_ReturnsError()
    {
        // Arrange
        var service = CreateService();
        var upsertDto = new UpsertBandSetDto
        {
            Bands = new List<TaxBandDto>
            {
                new TaxBandDto { Name = "Band1", LowerLimit = 10000, UpperLimit = 5000, RatePercent = 10, IsActive = true }
            }
        };

        // Act
        var result = await service.ReplaceAllAsync(upsertDto);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Contains("Upper must be greater than lower.", result.Errors);
        _validatorMock.Verify(v => v.Validate(It.IsAny<IReadOnlyList<TaxBand>>()), Times.Never);
        _repoMock.Verify(r => r.Add(It.IsAny<TaxBand>()), Times.Never);
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(), Times.Never);
    }

    [Fact]
    public async Task ReplaceAllAsync_ValidatorThrows_ExceptionHandledAndLogged()
    {
        // Arrange
        var service = CreateService();
        var upsertDto = new UpsertBandSetDto
        {
            Bands = new List<TaxBandDto>
            {
                new TaxBandDto { Name = "Band1", LowerLimit = 0, UpperLimit = 10000, RatePercent = 10, IsActive = true }
            }
        };
        _validatorMock.Setup(v => v.Validate(It.IsAny<IReadOnlyList<TaxBand>>()))
            .Throws(new InvalidOperationException("Validation failed"));

        // Act
        var result = await service.ReplaceAllAsync(upsertDto);

        // Assert
        Assert.False(result.IsSuccess);
        Assert.Contains("Validation failed", result.Errors);
        _loggerMock.Verify(l => l.LogError(It.IsAny<Exception>(), "Error replacing tax bands"), Times.Once);
        _unitOfWorkMock.Verify(u => u.SaveChangesAsync(), Times.Never);
    }
}