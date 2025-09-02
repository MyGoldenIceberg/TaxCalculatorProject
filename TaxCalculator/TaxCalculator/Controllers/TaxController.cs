using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using TaxCalculator.Core.DTOs;
using TaxCalculator.Core.Helpers;
using TaxCalculator.Core.Services.Interface;

namespace TaxCalculator.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class TaxController : BaseController
    {
        private readonly ITaxCalculator _calc;
        private readonly ITaxBandService _svc;
        public TaxController(ITaxBandService svc, ITaxCalculator calc, ILogger<TaxController> logger): base(logger)
        {
            _calc = calc;
            _svc = svc;
        }

        [HttpPost("calculate")]
        [AllowAnonymous]
        public IActionResult Calculate([FromBody] CalculateTaxRequest req)
        {
            if (req.GrossAnnualSalary < 0) 
                return Problem(title: "Invalid salary", detail: "GrossAnnualSalary must be >= 0", statusCode: 400);

            var bands = _svc.GetAllTaxBand();
            if (!bands.Any()) 
                return Problem(title: "No bands", detail: "No active tax bands configured.", statusCode: 422);

            var result = _calc.Calculate(req.GrossAnnualSalary, bands);
            return Success(result);
        }
    }
}
