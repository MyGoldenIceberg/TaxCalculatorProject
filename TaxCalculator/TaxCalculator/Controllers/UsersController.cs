using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using TaxCalculator.Core.DTOs;
using TaxCalculator.Core.Enums;
using TaxCalculator.Core.Helpers;
using TaxCalculator.Core.Services.Interface;

namespace TaxCalculator.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class UsersController : BaseController
    {
        private readonly IUserService _userService;
        public UsersController(IUserService userService, ILogger<UsersController> logger) : base(logger)
        {
            _userService = userService;
        }

        [HttpPost("register")]
        [AllowAnonymous]
        public async Task<IActionResult> RegisterUser([FromBody] UserRegistrationDto dto)
        {
            if (!ModelState.IsValid)
                return ApiResponse<string>(null, GetModelStateValidationError(), ApiResponseCodes.INVALID_REQUEST);

            try
            {
                await _userService.RegisterUserAsync(dto);
                return ApiResponse("User registered successfully");
            }
            catch (Exception ex)
            {
                return HandleError(ex, "Failed to register user");
            }
        }
    }
}
