using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MontajUI.Backend.Data;
using MontajUI.Backend.Models;
using System.Threading.Tasks;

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
        [HttpPost("register")]
        public async Task<ActionResult<AuthResponse>> Register(RegisterRequest request)
        {
            if (await _context.Users.AnyAsync(u => u.KullaniciAdi == request.KullaniciAdi))
            {
                return BadRequest("Kullanıcı adı zaten alınmış.");
            }

            // UYARI: Güvenli değil; demo amaçlı
            var newUser = new User
            {
                KullaniciAdi = request.KullaniciAdi,
                SifreHash = request.Sifre,
                Rol = "User"
            };

            _context.Users.Add(newUser);
            await _context.SaveChangesAsync();

            return await Login(new LoginRequest { KullaniciAdi = request.KullaniciAdi, Sifre = request.Sifre });
        }

        // POST: api/auth/login 1234
        [HttpPost("login")]
        public async Task<ActionResult<AuthResponse>> Login(LoginRequest request)
        {
            // UYARI: Şifre kontrolü demo amaçlı
            var user = await _context.Users.FirstOrDefaultAsync(u => 
                u.KullaniciAdi == request.KullaniciAdi && u.SifreHash == request.Sifre);

            if (user == null)
            {
                return Unauthorized("Geçersiz kullanıcı adı veya şifre.");
            }

            // Basit token; üretim için uygun değil
            var tokenString = $"DEMO_TOKEN_FOR_{user.KullaniciAdi}";
            
            return Ok(new AuthResponse
            {
                Token = tokenString,
                KullaniciAdi = user.KullaniciAdi,
                UserID = user.UserID
            });
        }
    }
}
