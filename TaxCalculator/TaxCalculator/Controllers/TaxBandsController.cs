using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using TaxCalculator.Core.DTOs;
using TaxCalculator.Core.Helpers;
using TaxCalculator.Core.Models;
using TaxCalculator.Core.Services.Interface;

namespace TaxCalculator.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class TaxBandsController : BaseController
    {
        private readonly ITaxBandService _svc;
        public TaxBandsController(ITaxBandService svc, ILogger<UsersController> logger) : base(logger)
        {
            _svc = svc;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var all = await _svc.GetAllAsync();
            var dto = all.OrderBy(x => x.LowerLimit)
                .Select(x => new TaxBandReadDto(x.Id, x.Name, x.LowerLimit, x.UpperLimit, x.RatePercent, x.IsActive));
            return Success(dto);
        }

        [HttpPut("set")]
        public async Task<IActionResult> UpdateAll(Guid id, [FromBody] UpsertBandSetDto dto)
        {
            var updated = await _svc.ReplaceAllAsync(dto);

            if (updated.ErrorMessages.Any())
            {
                var errors = string.Join("; ", updated.ErrorMessages);
                return Error<string>(errors);
            }

            var read = updated.Data.Select(x => new TaxBandReadDto(x.Id, x.Name, x.LowerLimit, x.UpperLimit, x.RatePercent, x.IsActive));
            return Success(read);
        }
    }
}
