using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using TaxCalculator.Core.Models;

namespace TaxCalculator.Core.Services.Interface
{
    public interface IBandSetValidator
    {
        void Validate(IReadOnlyList<TaxBand> bands);
    }
}
