using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TaxCalculator.Core.DTOs;
using TaxCalculator.Core.Models;
using TaxCalculator.Core.Services.Interface;

namespace TaxCalculator.Core.Services
{
    public class TaxesCalculator : ITaxCalculator
    {
        public CalculateTaxResponse Calculate(decimal grossAnnual, IReadOnlyList<TaxBand> bands)
        {
            var ordered = bands.OrderBy(b => b.LowerLimit).ToList();
            decimal annualTax = 0;
            var rows = new List<TaxBreakdownItemDto>();

            foreach (var b in ordered)
            {
                var start = (decimal)b.LowerLimit;
                var end = b.UpperLimit.HasValue ? (decimal)b.UpperLimit.Value : decimal.MaxValue;
                var portion = Math.Clamp(grossAnnual - start, 0, end - start);
                var tax = portion * b.RatePercent / 100m;

                annualTax += tax;
                rows.Add(new TaxBreakdownItemDto(b.Name, b.LowerLimit, b.UpperLimit, b.RatePercent, portion, tax));
            }

            var grossMonthly = Math.Round(grossAnnual / 12m, 2, MidpointRounding.AwayFromZero);
            var netAnnual = grossAnnual - annualTax;
            var netMonthly = Math.Round(netAnnual / 12m, 2, MidpointRounding.AwayFromZero);
            var monthlyTax = Math.Round(annualTax / 12m, 2, MidpointRounding.AwayFromZero);

            return new CalculateTaxResponse(
                GrossAnnual: grossAnnual,
                GrossMonthly: grossMonthly,
                NetAnnual: netAnnual,
                NetMonthly: netMonthly,
                AnnualTax: annualTax,
                MonthlyTax: monthlyTax,
                Breakdown: rows);
        }
    }
}
