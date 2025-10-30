using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using MontajUI.Backend.Data;
using MontajUI.Backend.Models;
using System;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using System.Threading.Tasks;
using BCryptNet = BCrypt.Net.BCrypt;

namespace MontajUI.Backend.Controllers
{
    // DTO'lar
    public class LoginRequest
    {
        public string KullaniciAdi { get; set; } = null!;
        public string Sifre { get; set; } = null!; // Plain text password from user
    }

    public class RegisterRequest
    {
        public string KullaniciAdi { get; set; } = null!;
        public string Sifre { get; set; } = null!;
    }
    
    public class AuthResponse
    {
        public string Token { get; set; } = null!;
        public string KullaniciAdi { get; set; } = null!;
        public int UserID { get; set; }
    }


    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IConfiguration _config;

        public AuthController(ApplicationDbContext context, IConfiguration config)
        {
            _context = context;
            _config = config;
        }

        // POST: api/auth/register
        [Authorize(Roles = "Admin")]
        [HttpPost("register")]
        public async Task<ActionResult<AuthResponse>> Register(RegisterRequest request)
        {
            if (await _context.Users.AnyAsync(u => u.KullaniciAdi == request.KullaniciAdi))
            {
                return BadRequest("Kullanıcı adı zaten alınmış.");
            }

            string passwordHash = BCryptNet.HashPassword(request.Sifre);

            var newUser = new User
            {
                KullaniciAdi = request.KullaniciAdi,
                SifreHash = passwordHash,
                Rol = "User"
            };

            _context.Users.Add(newUser);
            await _context.SaveChangesAsync();

            var tokenString = GenerateJwtToken(newUser);

            return Ok(new AuthResponse
            {
                Token = tokenString,
                KullaniciAdi = newUser.KullaniciAdi,
                UserID = newUser.UserID
            });
        }

        // POST: api/auth/login
        [HttpPost("login")]
        public async Task<ActionResult<AuthResponse>> Login(LoginRequest request)
        {
            var user = await _context.Users.FirstOrDefaultAsync(u =>
                u.KullaniciAdi == request.KullaniciAdi);

            if (user == null)
            {
                return Unauthorized("Geçersiz kullanıcı adı veya şifre.");
            }

            if (!BCryptNet.Verify(request.Sifre, user.SifreHash))
            {
                return Unauthorized("Geçersiz kullanıcı adı veya şifre.");
            }

            var tokenString = GenerateJwtToken(user);

            return Ok(new AuthResponse
            {
                Token = tokenString,
                KullaniciAdi = user.KullaniciAdi,
                UserID = user.UserID
            });
        }

        private string GenerateJwtToken(User user)
        {
            var key = _config["Jwt:Key"] ?? throw new InvalidOperationException("Jwt:Key configuration is missing");
            var issuer = _config["Jwt:Issuer"] ?? throw new InvalidOperationException("Jwt:Issuer configuration is missing");
            var audience = _config["Jwt:Audience"] ?? throw new InvalidOperationException("Jwt:Audience configuration is missing");

            var securityKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key));
            var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);

            var claims = new[]
            {
                new Claim(JwtRegisteredClaimNames.Sub, user.KullaniciAdi),
                new Claim(JwtRegisteredClaimNames.NameId, user.UserID.ToString()),
                new Claim(ClaimTypes.Role, user.Rol),
                new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
            };

            var token = new JwtSecurityToken(
                issuer: issuer,
                audience: audience,
                claims: claims,
                expires: DateTime.UtcNow.AddDays(1),
                signingCredentials: credentials);

            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }
}

