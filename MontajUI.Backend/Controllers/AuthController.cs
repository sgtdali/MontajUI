using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using MontajUI.Backend.Data;
using MontajUI.Backend.Models;
using System;
using System.Collections.Generic;
using System.IdentityModel.Tokens.Jwt;
using System.Linq;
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

    public class UserSummaryDto
    {
        public int UserID { get; set; }
        public string KullaniciAdi { get; set; } = null!;
        public string Rol { get; set; } = null!;
    }

    public class UpdateUserRoleRequest
    {
        public string Rol { get; set; } = null!;
    }

    public class ResetUserPasswordRequest
    {
        public string YeniSifre { get; set; } = null!;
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

        // GET: api/auth/users
        [Authorize(Roles = "Admin")]
        [HttpGet("users")]
        public async Task<ActionResult<IEnumerable<UserSummaryDto>>> GetUsers()
        {
            var users = await _context.Users
                .AsNoTracking()
                .OrderBy(u => u.KullaniciAdi)
                .Select(u => new UserSummaryDto
                {
                    UserID = u.UserID,
                    KullaniciAdi = u.KullaniciAdi,
                    Rol = u.Rol
                })
                .ToListAsync();

            return Ok(users);
        }

        // DELETE: api/auth/users/{id}
        [Authorize(Roles = "Admin")]
        [HttpDelete("users/{id:int}")]
        public async Task<IActionResult> DeleteUser(int id)
        {
            var currentUserIdClaim = User.FindFirstValue(JwtRegisteredClaimNames.NameId)
                ?? User.FindFirstValue(ClaimTypes.NameIdentifier);

            if (currentUserIdClaim != null && int.TryParse(currentUserIdClaim, out var currentUserId) && currentUserId == id)
            {
                return BadRequest("Yonetici kendi hesabini silemez.");
            }

            var user = await _context.Users.FindAsync(id);
            if (user == null)
            {
                return NotFound();
            }

            _context.Users.Remove(user);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        // PUT: api/auth/users/{id}/password
        [Authorize(Roles = "Admin")]
        [HttpPut("users/{id:int}/password")]
        public async Task<IActionResult> ResetPassword(int id, ResetUserPasswordRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.YeniSifre))
            {
                return BadRequest("Yeni sifre bos olamaz.");
            }

            var user = await _context.Users.FindAsync(id);
            if (user == null)
            {
                return NotFound();
            }

            user.SifreHash = BCryptNet.HashPassword(request.YeniSifre);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        private static readonly HashSet<string> AllowedRoles = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            "Admin",
            "User",
            "ToolUser"
        };

        // PUT: api/auth/users/{id}/role
        [Authorize(Roles = "Admin")]
        [HttpPut("users/{id:int}/role")]
        public async Task<IActionResult> UpdateRole(int id, UpdateUserRoleRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Rol))
            {
                return BadRequest("Rol bos olamaz.");
            }

            if (!AllowedRoles.Contains(request.Rol))
            {
                return BadRequest("Gecersiz rol.");
            }

            var user = await _context.Users.FindAsync(id);
            if (user == null)
            {
                return NotFound();
            }

            string normalizedRole = AllowedRoles.First(role =>
                role.Equals(request.Rol, StringComparison.OrdinalIgnoreCase));

            user.Rol = normalizedRole;
            await _context.SaveChangesAsync();

            return NoContent();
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

