using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using TaxCalculator.Core.DTOs.Login;
using TaxCalculator.Core.Enums;
using TaxCalculator.Core.Helpers;
using TaxCalculator.Core.Services;
using TaxCalculator.Core.Services.Interface;

namespace TaxCalculator.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : BaseController
    {
        private readonly IUserService _userService;
        private readonly JwtTokenService _jwtTokenService;

        public AuthController(IUserService userService, JwtTokenService jwtTokenService, ILogger<AuthController> logger)
            : base(logger)
        {
            _userService = userService;
            _jwtTokenService = jwtTokenService;
        }

        [HttpPost("login")]
        [AllowAnonymous]
        public IActionResult Login([FromBody] LoginDto dto)
        {
            try
            {
                var user = _userService.GetByUsername(dto.Username);
                if (user == null)
                    return ApiResponse<string>(null, "Invalid username or password", ApiResponseCodes.UNAUTHORIZED);

                if (!VerifyPassword(dto.Password, user.PasswordHash))
                    return ApiResponse<string>(null, "Invalid username or password", ApiResponseCodes.UNAUTHORIZED);

                var token = _jwtTokenService.GenerateToken(user);
                return ApiResponse(token, "Login successful");
            }
            catch (Exception ex)
            {
                return HandleError(ex, "Login failed");
            }
        }

        private bool VerifyPassword(string password, string hash)
        {
            return BCrypt.Net.BCrypt.Verify(password, hash);
        }
    }
}
