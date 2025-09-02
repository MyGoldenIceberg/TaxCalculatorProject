using Microsoft.Extensions.Logging;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TaxCalculator.Core.DTOs;
using TaxCalculator.Core.Helpers;
using TaxCalculator.Core.Models;
using TaxCalculator.Core.Repository;
using TaxCalculator.Core.Repository.Interface;
using TaxCalculator.Core.Services.Interface;

namespace TaxCalculator.Core.Services
{
    public class TaxBandService : Service<TaxBand>, ITaxBandService
    {
        private readonly IBandSetValidator _validator;
        private readonly IRepository<TaxBand> _repo;
        private readonly ILogger<TaxBandService> _logger;
        public TaxBandService(ILogger<TaxBandService> logger, IUnitOfWork unitOfWork, IRepository<TaxBand> repo, IBandSetValidator validator) :base(unitOfWork)
        {
            _validator = validator;
            _repo = repo;
            _logger = logger;
        }

        public IReadOnlyList<TaxBand> GetAllTaxBand()
        {
            return Query().ToList();
        }

        public async Task<ResultModel<IReadOnlyList<TaxBand>>> ReplaceAllAsync(UpsertBandSetDto set)
        {
            var resultModel = new ResultModel<IReadOnlyList<TaxBand>>();
            try
            {
                // Load current
                var current = await GetAllAsync();
                var byId = current.ToDictionary(b => b.Id, b => b);

                // Builds the prospective set from incoming entries
                var next = new List<TaxBand>(set.Bands.Count);
                foreach (var e in set.Bands)
                {
                    if (e.RatePercent < 0 || e.LowerLimit < 0)
                    {
                        resultModel.AddError("Limits/rate must be non-negative.");
                        return resultModel;
                    }
                    if (e.UpperLimit.HasValue && e.UpperLimit.Value <= e.LowerLimit)
                    {
                        resultModel.AddError("Upper must be greater than lower.");
                        return resultModel;
                    }

                    if (e.Id is { } id && byId.TryGetValue(id, out var existing))
                    {
                        // clone onto existing (so EF tracks correctly)
                        existing.Name = e.Name;
                        existing.LowerLimit = e.LowerLimit;
                        existing.UpperLimit = e.UpperLimit;
                        existing.RatePercent = e.RatePercent;
                        existing.IsActive = e.IsActive;
                        next.Add(existing);
                    }
                    else
                    {
                        next.Add(new TaxBand
                        {
                            Name = e.Name,
                            LowerLimit = e.LowerLimit,
                            UpperLimit = e.UpperLimit,
                            RatePercent = e.RatePercent,
                            IsActive = e.IsActive
                        });
                    }
                }

                // Validate the full set (contiguous, no overlap, single open-ended last)
                _validator.Validate(next);

                foreach (var band in next)
                {
                    if (band.Id == default || !byId.ContainsKey(band.Id))
                        _repo.Add(band);
                    else
                        _repo.Update(band);
                }

                // Remove (or soft-archive) bands that are not in the new set
                var nextIds = next.Where(b => b.Id != default).Select(b => b.Id).ToHashSet();
                foreach (var obsolete in current.Where(c => !nextIds.Contains(c.Id)))
                {
                    _repo.Remove(obsolete);
                }

                await _unitOfWork.SaveChangesAsync();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error replacing tax bands");
                resultModel.AddError(ex.Message);
                if (ex.InnerException is not null)
                {
                    _logger.LogError(ex.InnerException, "Inner exception");
                    resultModel.AddError(ex.InnerException.Message);
                }
            }
            

            var saved = await GetAllAsync();
            resultModel.Data = saved.OrderBy(b => b.LowerLimit).ToList();
            return resultModel;
        }
    }
}
