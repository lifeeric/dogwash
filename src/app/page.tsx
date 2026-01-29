import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Bath,
  ShieldCheck,
  Zap,
  Smartphone,
  ArrowRight,
  CreditCard,
  Users,
  Settings,
} from "lucide-react";

export default function Home() {
  return (
    // <div className="flex flex-col min-h-screen bg-white">
    //   {/* Navigation */}
    //   <header className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-md border-b border-slate-100">
    //     <div className="container mx-auto px-4 h-16 flex items-center justify-between">
    //       <div className="flex items-center gap-2">
    //         <div className="w-10 h-10 bg-teal-600 rounded-xl flex items-center justify-center shadow-lg shadow-teal-600/20">
    //           <Bath className="text-white w-6 h-6" />
    //         </div>
    //         <span className="text-xl font-bold tracking-tight text-slate-900">PetScrub</span>
    //       </div>

    //       <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
    //         <Link href="#features" className="hover:text-teal-600 transition-colors">Features</Link>
    //         <Link href="#solutions" className="hover:text-teal-600 transition-colors">Solutions</Link>
    //         <Link href="#about" className="hover:text-teal-600 transition-colors">About</Link>
    //       </nav>

    //       <div className="flex items-center gap-4">
    //         <Link href="/login">
    //           <Button variant="ghost" className="text-slate-600">Login</Button>
    //         </Link>
    //         <Link href="/signup">
    //           <Button className="bg-teal-600 hover:bg-teal-700 text-white rounded-full px-6 shadow-lg shadow-teal-600/20">
    //             Get Started
    //           </Button>
    //         </Link>
    //       </div>
    //     </div>
    //   </header>

    //   <main className="flex-grow pt-16">
    //     {/* Hero Section */}
    //     <section className="relative overflow-hidden py-20 lg:py-32">
    //       <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-teal-50 to-white -z-10" />
    //       <div className="container mx-auto px-4 grid lg:grid-cols-2 gap-12 items-center">
    //         <div className="space-y-8 max-w-2xl">
    //           <div className="inline-flex items-center gap-2 px-3 py-1 bg-teal-100 text-teal-700 rounded-full text-xs font-bold uppercase tracking-wider">
    //             <Zap className="w-3 h-3" />
    //             Next-Gen Pet Care Platform
    //           </div>
    //           <h1 className="text-5xl lg:text-7xl font-extrabold text-slate-900 leading-[1.1]">
    //             Scale Your Dog Wash <span className="text-teal-600">Business</span> with ease.
    //           </h1>
    //           <p className="text-xl text-slate-600 leading-relaxed">
    //             The ultimate multi-tenant SaaS platform for modern self-service pet wash units.
    //             Powerful hardware control, seamless payments, and real-time management.
    //           </p>
    //           <div className="flex flex-col sm:flex-row gap-4 pt-4">
    //             <Link href="/signup">
    //               <Button size="lg" className="bg-teal-600 hover:bg-teal-700 text-white rounded-full h-14 px-8 text-lg shadow-xl shadow-teal-600/30 group">
    //                 Start Your Fleet
    //                 <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
    //               </Button>
    //             </Link>
    //             <Link href="#demo">
    //               <Button size="lg" variant="outline" className="rounded-full h-14 px-8 text-lg border-2 border-slate-200 hover:bg-slate-50">
    //                 Live Demo
    //               </Button>
    //             </Link>
    //           </div>
    //           <div className="flex items-center gap-6 pt-8 border-t border-slate-200">
    //             <div className="flex -space-x-3">
    //               {[1, 2, 3, 4].map((i) => (
    //                 <div key={i} className="w-10 h-10 rounded-full border-2 border-white bg-slate-200 overflow-hidden">
    //                   <Image src={`https://i.pravatar.cc/100?img=${i + 10}`} alt="User" width={40} height={40} />
    //                 </div>
    //               ))}
    //             </div>
    //             <p className="text-sm text-slate-500">
    //               Trusted by <span className="font-bold text-slate-900">500+</span> boutique pet owners worldwide.
    //             </p>
    //           </div>
    //         </div>

    //         <div className="relative">
    //           <div className="absolute -top-12 -left-12 w-64 h-64 bg-teal-200/50 rounded-full blur-3xl -z-10 animate-pulse" />
    //           <div className="absolute -bottom-12 -right-12 w-64 h-64 bg-blue-200/50 rounded-full blur-3xl -z-10 animate-pulse delay-700" />
    //           <div className="relative rounded-3xl overflow-hidden shadow-2xl border-4 border-white">
    //             <Image
    //               src="/hero.png"
    //               alt="PetScrub Dog Wash Machine"
    //               width={800}
    //               height={800}
    //               className="w-full object-cover"
    //               priority
    //             />
    //             <div className="absolute bottom-6 left-6 right-6 bg-white/10 backdrop-blur-xl border border-white/20 p-6 rounded-2xl shadow-xl">
    //               <div className="flex items-center justify-between mb-2">
    //                 <span className="text-white font-bold">Live Status: Downtown Unit</span>
    //                 <div className="flex items-center gap-2">
    //                   <span className="w-2 h-2 bg-green-400 rounded-full animate-ping" />
    //                   <span className="text-green-400 text-xs font-bold uppercase">Online</span>
    //                 </div>
    //               </div>
    //               <div className="grid grid-cols-2 gap-4">
    //                 <div className="bg-white/10 rounded-xl p-3">
    //                   <p className="text-white/60 text-[10px] uppercase font-bold">Daily Revenue</p>
    //                   <p className="text-white text-xl font-bold">$435.00</p>
    //                 </div>
    //                 <div className="bg-white/10 rounded-xl p-3">
    //                   <p className="text-white/60 text-[10px] uppercase font-bold">Active Wash</p>
    //                   <p className="text-white text-xl font-bold">12m Left</p>
    //                 </div>
    //               </div>
    //             </div>
    //           </div>
    //         </div>
    //       </div>
    //     </section>

    //     {/* Features Section */}
    //     <section id="features" className="py-24 bg-slate-50">
    //       <div className="container mx-auto px-4">
    //         <div className="text-center max-w-3xl mx-auto mb-20 space-y-4">
    //           <h2 className="text-teal-600 font-bold uppercase tracking-widest text-sm">Features</h2>
    //           <h3 className="text-4xl lg:text-5xl font-extrabold text-slate-900">Built for scale, designed for simplicity.</h3>
    //           <p className="text-lg text-slate-600">
    //             Everything you need to manage your pet wash empire from a single dashboard.
    //           </p>
    //         </div>

    //         <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
    //           {[
    //             {
    //               icon: <Zap className="w-6 h-6 text-orange-500" />,
    //               title: "Real-time Control",
    //               desc: "Instant machine activation and status updates via Supabase Realtime technology."
    //             },
    //             {
    //               icon: <ShieldCheck className="w-6 h-6 text-teal-600" />,
    //               title: "Stripe Connect",
    //               desc: "Automated split payments between platform and tenants. Instant revenue sharing."
    //             },
    //             {
    //               icon: <Smartphone className="w-6 h-6 text-blue-600" />,
    //               title: "Mobile First",
    //               desc: "Dedicated guest checkout via QR codes. No app download required for customers."
    //             },
    //             {
    //               icon: <CreditCard className="w-6 h-6 text-purple-600" />,
    //               title: "Credit System",
    //               desc: "Dual-pricing tiers for Self-Serve and Professional 'Done-For-You' services."
    //             },
    //             {
    //               icon: <Users className="w-6 h-6 text-pink-600" />,
    //               title: "Multi-Role RBAC",
    //               desc: "Tailored dashboards for Super Admins, Tenants, Contractors, and Customers."
    //             },
    //             {
    //               icon: <Settings className="w-6 h-6 text-slate-600" />,
    //               title: "IoT Middleware",
    //               desc: "Hardened API for ESP32 hardware with offline resilience and polling failsafes."
    //             }
    //           ].map((feature, i) => (
    //             <div key={i} className="bg-white p-10 rounded-3xl border border-slate-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
    //               <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center mb-6">
    //                 {feature.icon}
    //               </div>
    //               <h4 className="text-xl font-bold text-slate-900 mb-3">{feature.title}</h4>
    //               <p className="text-slate-600 leading-relaxed">{feature.desc}</p>
    //             </div>
    //           ))}
    //         </div>
    //       </div>
    //     </section>

    //     {/* Cta Section */}
    //     <section className="py-24">
    //       <div className="container mx-auto px-4">
    //         <div className="bg-slate-900 rounded-[3rem] overflow-hidden relative p-12 lg:p-24 text-center">
    //           <div className="absolute top-0 right-0 w-96 h-96 bg-teal-500/20 blur-[120px] rounded-full -translate-y-1/2 translate-x-1/2" />
    //           <div className="absolute bottom-0 left-0 w-96 h-96 bg-blue-500/20 blur-[120px] rounded-full translate-y-1/2 -translate-x-1/2" />

    //           <div className="relative z-10 max-w-3xl mx-auto space-y-10 text-white">
    //             <h2 className="text-4xl lg:text-6xl font-extrabold leading-tight">
    //               Ready to modernize your dog wash business?
    //             </h2>
    //             <p className="text-xl text-slate-400">
    //               Join the hundreds of owners who have scaled their operations with PetScrub.
    //             </p>
    //             <div className="flex flex-col sm:flex-row gap-4 justify-center">
    //               <Link href="/signup">
    //                 <Button size="lg" className="bg-teal-600 hover:bg-teal-700 text-white rounded-full h-16 px-10 text-lg font-bold">
    //                   Create Your Account
    //                 </Button>
    //               </Link>
    //               <Button size="lg" variant="outline" className="rounded-full h-16 px-10 text-lg font-bold bg-white/5 border-white/20 text-white hover:bg-white/10">
    //                 Contact Sales
    //               </Button>
    //             </div>
    //           </div>
    //         </div>
    //       </div>
    //     </section>
    //   </main>

    //   {/* Footer */}
    //   <footer className="bg-white border-t border-slate-100 py-20">
    //     <div className="container mx-auto px-4">
    //       <div className="grid md:grid-cols-4 gap-12 mb-16">
    //         <div className="space-y-6">
    //           <div className="flex items-center gap-2">
    //             <div className="w-8 h-8 bg-teal-600 rounded-lg flex items-center justify-center">
    //               <Bath className="text-white w-5 h-5" />
    //             </div>
    //             <span className="text-xl font-bold tracking-tight text-slate-900">PetScrub</span>
    //           </div>
    //           <p className="text-slate-500 text-sm leading-relaxed">
    //             Leading the digital transformation of the self-service pet care industry.
    //           </p>
    //         </div>

    //         <div>
    //           <h5 className="font-bold text-slate-900 mb-6">Product</h5>
    //           <ul className="space-y-4 text-sm text-slate-600">
    //             <li><Link href="#features" className="hover:text-teal-600">Features</Link></li>
    //             <li><Link href="#" className="hover:text-teal-600">IoT Hardware</Link></li>
    //             <li><Link href="#" className="hover:text-teal-600">Pricing</Link></li>
    //           </ul>
    //         </div>

    //         <div>
    //           <h5 className="font-bold text-slate-900 mb-6">Company</h5>
    //           <ul className="space-y-4 text-sm text-slate-600">
    //             <li><Link href="#" className="hover:text-teal-600">About Us</Link></li>
    //             <li><Link href="#" className="hover:text-teal-600">Careers</Link></li>
    //             <li><Link href="#" className="hover:text-teal-600">Contact</Link></li>
    //           </ul>
    //         </div>

    //         <div>
    //           <h5 className="font-bold text-slate-900 mb-6">Legal</h5>
    //           <ul className="space-y-4 text-sm text-slate-600">
    //             <li><Link href="#" className="hover:text-teal-600">Privacy Policy</Link></li>
    //             <li><Link href="#" className="hover:text-teal-600">Terms of Service</Link></li>
    //           </ul>
    //         </div>
    //       </div>

    //       <div className="pt-12 border-t border-slate-100 flex flex-col md:flex-row justify-between items-center gap-6">
    //         <p className="text-slate-400 text-sm">
    //           © 2026 PetScrub. All rights reserved.
    //         </p>
    //         <div className="flex items-center gap-6">
    //           {/* Social icons would go here */}
    //         </div>
    //       </div>
    //     </div>
    //   </footer>
    // </div>

    <div className="flex items-center gap-4 justify-center h-screen">
      <Link href="/login">
        <Button variant="ghost" className="text-slate-600">
          Login
        </Button>
      </Link>
      <Link href="/signup">
        <Button className="bg-teal-600 hover:bg-teal-700 text-white rounded-full px-6 shadow-lg shadow-teal-600/20">
          Get Started
        </Button>
      </Link>
    </div>
  );
}
