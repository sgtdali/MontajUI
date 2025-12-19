import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { ArrowRight, CalendarDays, Truck } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

type NavItem = {
  id: string;
  title: string;
  description: string;
  accentColor: string; // Tailwind color class for border/text
  action?: () => void;
  comingSoon?: boolean;
  badgeText?: string;
  icon?: LucideIcon;
};

const MainNavigation: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const role = user?.role?.toLowerCase();
  const isAdmin = role === 'admin';
  const isToolUser = role === 'tooluser';

  const navItems: NavItem[] = useMemo(() => {
    const base: NavItem[] = [
      {
        id: 'projects',
        title: 'Projeler',
        description: 'Proje akışları, dashboard ve tüm dosyalar tek ekranda.',
        accentColor: 'blue-500',
        action: () => navigate('/projects'),
      },
      {
        id: 'equipment',
        title: 'Aparat / Ekipman',
        description: 'Atölye aparatlarınızı ve ekipman envanterinizi takip edin.',
        accentColor: 'emerald-500',
        action: () => navigate('/equipment'),
      },
      {
        id: 'personnel',
        title: 'Personel',
        description: 'İzin, görevlendirme ve çalışma durumlarını merkezi olarak yönetin.',
        accentColor: 'orange-500',
        action: () => navigate('/personnel/list'),
      },
      {
        id: 'instructions',
        title: 'Talimat Paneli',
        description: 'Montaj talimatlarını oluşturun, düzenleyin ve arayıp bulun.',
        accentColor: 'purple-500',
        action: () => navigate('/instructions'),
      },
      {
        id: 'scheduler',
        title: 'Project Scheduler',
        description: 'Grid + Gantt ekranında bağımlılıkları ve kaynakları planlayın.',
        accentColor: 'cyan-500',
        action: () => navigate('/projects/scheduler'),
        icon: CalendarDays,
      },
      {
        id: 'site-logs',
        title: 'Site Logs',
        description: 'Saha günlükleri ve operasyonel notlar.',
        accentColor: 'emerald-600',
        action: () => navigate('/site/logs'),
      },
      {
        id: 'issues',
        title: 'Issue Tracker',
        description: 'Riskler, açık maddeler ve takip aksiyonları.',
        accentColor: 'orange-600',
        action: () => navigate('/issues'),
      },
      {
        id: 'logistics',
        title: 'Lojistik Planlama',
        description: 'Paketleme, konteyner yukleme ve sevkiyat planlamasi.',
        accentColor: 'teal-600',
        action: () => navigate('/logistics'),
        icon: Truck,
      },
      {
        id: 'overview',
        title: 'Management Overview',
        description: 'Proje KPI ve kaynak özetleri tek ekranda.',
        accentColor: 'purple-600',
        action: () => navigate('/reports/overview'),
      },
      {
        id: 'admin',
        title: 'Admin Panel',
        description: 'Kullanıcı rollerini ve hesapları yönetin.',
        accentColor: 'slate-600',
        action: isAdmin ? () => navigate('/admin') : undefined,
        comingSoon: !isAdmin,
        badgeText: !isAdmin ? 'Yetki Gerekli' : undefined,
      },
    ];

    if (isToolUser) {
      return base.filter((item) => item.id === 'equipment');
    }

    return base;
  }, [isAdmin, isToolUser, navigate]);

  return (
    <div className="min-h-screen w-full bg-slate-50/50 p-4 sm:p-6 lg:p-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-8">
        {/* Hero Section */}
        <div className="relative overflow-hidden rounded-3xl bg-white p-8 shadow-xl shadow-slate-200/50 sm:p-10">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 via-transparent to-transparent" />
          <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600">
                Merhaba {user?.username ?? 'Kullanıcı'}
              </div>
              <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">
                Montaj operasyonlarınız için hafif ve hızlı bir kontrol merkezi
              </h1>
              <p className="text-lg text-slate-600 leading-relaxed">
                Projeler, talimatlar ve aparat listeleri tek merkezde. Ekip arkadaşlarınızla
                aynı bilgiyi paylaşırken sürecinizi kontrol altında tutun.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                size="lg"
                className="rounded-full bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-600/20"
                onClick={() => navigate('/projects')}
              >
                Projelere Git
              </Button>
              <Button
                variant="ghost"
                size="lg"
                className="rounded-full text-slate-600 hover:bg-slate-100"
                onClick={logout}
              >
                Çıkış Yap
              </Button>
            </div>
          </div>
        </div>

        {/* Grid Section */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {navItems.map((item) => (
            <Card
              key={item.id}
              className={`group relative overflow-hidden border-slate-200 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-200/50 ${item.comingSoon ? 'opacity-75 cursor-not-allowed' : 'cursor-pointer'
                }`}
              onClick={!item.comingSoon ? item.action : undefined}
            >
              <div className={`absolute top-0 left-0 h-1 w-full bg-${item.accentColor}`} />

              <CardHeader className="pb-2">
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      #{item.id}
                    </span>
                    {item.icon && (
                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-full bg-${item.accentColor}/10 text-${item.accentColor}`}
                      >
                        <item.icon className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>
                  {item.comingSoon && (
                    <Badge variant="secondary" className="bg-slate-100 text-slate-600">
                      {item.badgeText ?? 'Yakında'}
                    </Badge>
                  )}
                </div>
                <CardTitle className="text-xl font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                  {item.title}
                </CardTitle>
              </CardHeader>

              <CardContent>
                <p className="text-slate-600 leading-relaxed">
                  {item.description}
                </p>
              </CardContent>

              <CardFooter className="pt-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                  <span>Ayrıntılara bak</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </div>
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};

export default MainNavigation;
