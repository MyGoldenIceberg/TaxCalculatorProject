using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TaxCalculator.Core.DTOs;
using TaxCalculator.Core.Helpers;
using TaxCalculator.Core.Models;
using TaxCalculator.Core.Repository.Interface;

namespace TaxCalculator.Core.Services.Interface
{
    public interface ITaxBandService : IService<TaxBand>
    {
        IReadOnlyList<TaxBand> GetAllTaxBand();
        Task<ResultModel<IReadOnlyList<TaxBand>>> ReplaceAllAsync(UpsertBandSetDto set);
    }
}
