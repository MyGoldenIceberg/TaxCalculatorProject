using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TaxCalculator.Core.Models;
using TaxCalculator.Core.Services.Interface;

namespace TaxCalculator.Core.Services
{
    public class BandSetValidator : IBandSetValidator
    {
        public void Validate(IReadOnlyList<TaxBand> bands)
        {
            var ordered = bands.OrderBy(b => b.LowerLimit).ToList();
            if (!ordered.Any()) throw new InvalidOperationException("At least one band is required.");

            var openEnded = ordered.Where(b => b.UpperLimit is null).ToList();
            if (openEnded.Count != 1)
                throw new InvalidOperationException("Exactly one open-ended (top) band is required.");
            if (!ReferenceEquals(openEnded[0], ordered[^1]) && ordered[^1].Id != openEnded[0].Id)
                throw new InvalidOperationException("Open-ended band must be the last band.");

            for (int i = 0; i < ordered.Count - 1; i++)
            {
                var a = ordered[i]; var n = ordered[i + 1];
                if (a.UpperLimit is null)
                    throw new InvalidOperationException($"Band '{a.Name}' is open-ended but not last.");
                if (a.UpperLimit > n.LowerLimit)
                    throw new InvalidOperationException($"Overlap: '{a.Name}' upper {a.UpperLimit} > next lower {n.LowerLimit}.");
                if (a.UpperLimit < n.LowerLimit)
                    throw new InvalidOperationException($"Gap: '{a.Name}' upper {a.UpperLimit} != next lower {n.LowerLimit}.");
            }
        }
    }
}
