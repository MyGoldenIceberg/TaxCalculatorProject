using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TaxCalculator.Core.DTOs;
using TaxCalculator.Core.Models;

namespace TaxCalculator.Core.Services.Interface
{
    public interface ITaxCalculator
    {
        CalculateTaxResponse Calculate(decimal grossAnnualSalary, IReadOnlyList<TaxBand> bands);
    }
}
