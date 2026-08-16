import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { Leaf, Sprout, ShoppingBag, Droplets, LayoutDashboard, Plus, UploadCloud, X, Minus, Trash2, CheckCircle2, User, LogOut, Award, ShieldCheck, FileText, UserCheck, Video, Phone, MapPin, Check, HelpCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { collection, addDoc, onSnapshot, query, orderBy } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { db, storage, auth } from './firebase';
import { useCartStore, useAuthStore } from './store';
import './index.css';

const Navbar = () => {
  const { items, toggleCart } = useCartStore();
  const { user } = useAuthStore();
  const cartCount = items.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <nav className="sticky top-0 z-50 w-full backdrop-blur-md bg-white/80 border-b border-earth-200">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Leaf className="h-8 w-8 text-primary-600" />
          <span className="text-2xl font-bold text-earth-900 tracking-tight">Vatica</span>
        </div>
        <div className="hidden md:flex items-center space-x-8">
          <Link to="/" className="text-earth-700 hover:text-primary-600 font-medium transition-colors">Shop Plants</Link>
          <Link to="/vasudha" className="text-earth-700 hover:text-primary-600 font-medium transition-colors flex items-center gap-1">
            <Droplets className="h-4 w-4" /> Vasudha Testing
          </Link>
          <Link to="/bulk" className="text-earth-700 hover:text-primary-600 font-medium transition-colors">Wholesale</Link>
        </div>
        <div className="flex items-center space-x-4">
          {user ? (
            <div className="flex items-center gap-4">
              <span className="text-sm font-medium text-earth-600 hidden md:inline-block">
                {user.email || user.phoneNumber}
              </span>
              <button onClick={() => signOut(auth)} className="text-earth-500 hover:text-primary-600 cursor-pointer">
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          ) : (
            <button 
              onClick={() => useAuthStore.getState().setGuestMode(false)} 
              className="text-earth-600 hover:text-primary-600 font-medium flex items-center gap-2 cursor-pointer"
            >
              <User className="h-5 w-5" /> <span className="hidden md:inline-block">Sign In</span>
            </button>
          )}

          <Link to="/admin" className="text-earth-500 hover:text-primary-600">
            <LayoutDashboard className="h-5 w-5" />
          </Link>
          <button onClick={toggleCart} className="relative flex items-center justify-center h-10 w-10 rounded-full bg-primary-50 text-primary-700 hover:bg-primary-100 transition-colors cursor-pointer">
            <ShoppingBag className="h-5 w-5" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-primary-600 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center shadow-sm">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </nav>
  );
};

const fallbackProducts = [
  {
    id: 'f1',
    name: 'Fiddle Leaf Fig',
    price: 35.00,
    imageUrl: 'https://images.unsplash.com/photo-1597055181300-e3633a207518?auto=format&fit=crop&q=80&w=600'
  },
  {
    id: 'f2',
    name: 'Monstera Deliciosa',
    price: 28.00,
    imageUrl: 'https://images.unsplash.com/photo-1614594975525-e45190c55d0b?auto=format&fit=crop&q=80&w=600'
  },
  {
    id: 'f3',
    name: 'Snake Plant Laurentii',
    price: 22.00,
    imageUrl: 'https://images.unsplash.com/photo-1596547609652-9cf5d8d76921?auto=format&fit=crop&q=80&w=600'
  },
  {
    id: 'f4',
    name: 'Golden Pothos',
    price: 18.00,
    imageUrl: 'https://images.unsplash.com/photo-1596436889106-be35e843f974?auto=format&fit=crop&q=80&w=600'
  }
];

// Refined leaf shape — realistic teardrop used in branch rendering

interface LeafData { x: number; y: number; angle: number; scale: number; fill: string; stroke: string; startX: number; }

const generateHangingLeaves = (count: number, startX: number, startY: number, length: number, swayIntensity: number, colorShift: number): LeafData[] => {
  const palettes = [
    { fill: '#166534', stroke: '#14532d' },
    { fill: '#15803d', stroke: '#166534' },
    { fill: '#16a34a', stroke: '#15803d' },
    { fill: '#22c55e', stroke: '#16a34a' },
    { fill: '#4ade80', stroke: '#22c55e' },
    { fill: '#86efac', stroke: '#4ade80' },
    { fill: '#134e2a', stroke: '#0f3d22' },
  ];
  return Array.from({ length: count }).map((_, i) => {
    const t = i / (count - 1);
    const y = startY + t * length;
    const x = startX + Math.sin(t * Math.PI * 2.5) * swayIntensity;
    const angle = (i % 2 === 0 ? 50 : -50) + Math.cos(t * Math.PI) * 20;
    const scale = (0.55 + Math.sin(t * Math.PI) * 0.45) * (0.7 + (i % 3) * 0.15);
    const pal = palettes[(i + colorShift) % palettes.length];
    return { x, y, angle, scale, fill: pal.fill, stroke: pal.stroke, startX };
  });
};



const CreeperAnimation = ({ products }: { products: any[] }) => {
  const [phase, setPhase] = useState<'reset' | 'push-out' | 'pause' | 'grab' | 'pull-in'>('reset');
  const [productIndex, setProductIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const addItem = useCartStore(state => state.addItem);

  const activeProducts = products && products.length > 0 ? products.slice(0, 5) : fallbackProducts;
  const currentProduct = activeProducts[productIndex];

  useEffect(() => {
    if (isHovered) {
      setPhase('pause');
      return;
    }

    const runAnimation = () => {
      setPhase('reset');
      
      const t0 = setTimeout(() => {
        setPhase('push-out');
      }, 80);
      
      const t1 = setTimeout(() => {
        setPhase('pause');
      }, 1550);
      
      const t2 = setTimeout(() => {
        setPhase('grab');
      }, 3550);
      
      const t3 = setTimeout(() => {
        setPhase('pull-in');
      }, 4450);
      
      const t4 = setTimeout(() => {
        setProductIndex((prev) => (prev + 1) % activeProducts.length);
        setPhase('reset');
      }, 5750);

      return [t0, t1, t2, t3, t4];
    };

    let timeouts = runAnimation();

    const interval = setInterval(() => {
      timeouts.forEach(clearTimeout);
      timeouts = runAnimation();
    }, 6200);

    return () => {
      clearInterval(interval);
      timeouts.forEach(clearTimeout);
    };
  }, [isHovered, activeProducts.length]);

  const [branches] = useState(() => [
    generateHangingLeaves(30, 22, 0, 430, 14, 0),
    generateHangingLeaves(24, 62, 0, 370, 18, 2),
    generateHangingLeaves(20, 104, 0, 310, 11, 4)
  ]);

  const getCardStyle = () => {
    if (phase === 'reset') {
      return {
        transform: 'translate(-300px, 50px) scale(0.34) rotate(-18deg)',
        opacity: 0,
        transition: 'none'
      };
    }
    if (phase === 'push-out') {
      return {
        transform: 'translate(0px, 0px) scale(1) rotate(2deg)',
        opacity: 1,
        transition: 'transform 1450ms cubic-bezier(0.16, 1, 0.3, 1), opacity 450ms ease'
      };
    }
    if (phase === 'pull-in') {
      return {
        transform: 'translate(-300px, 50px) scale(0.38) rotate(-18deg)',
        opacity: 0,
        transition: 'transform 1200ms cubic-bezier(0.77, 0, 0.18, 1), opacity 850ms ease 250ms'
      };
    }
    return {
      transform: 'translate(0px, 0px) scale(1) rotate(2deg)',
      opacity: 1,
      transition: 'transform 400ms ease, opacity 400ms ease'
    };
  };

  const isOut = phase === 'push-out' || phase === 'pause' || phase === 'grab' || phase === 'pull-in';
  const isPushing = phase === 'push-out' || phase === 'pause' || phase === 'grab';
  const isGrabbing = phase === 'grab' || phase === 'pull-in';
  const isPulling = phase === 'pull-in';

  return (
    <div className="relative w-full aspect-[4/3] bg-[#f8fbf2] border border-primary-100 rounded-lg shadow-inner overflow-hidden flex items-center justify-center">
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(22,101,52,0.08)_1px,transparent_1px),linear-gradient(rgba(67,48,43,0.06)_1px,transparent_1px)] bg-[size:42px_42px] pointer-events-none" />
      <div className="absolute left-0 top-0 h-full w-28 bg-gradient-to-r from-primary-900/15 to-transparent pointer-events-none" />

      <svg className="absolute inset-0 w-full h-full select-none" viewBox="0 0 600 450">
        <defs>
          <linearGradient id="stemGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7c3f12" />
            <stop offset="100%" stopColor="#3f2618" />
          </linearGradient>
          <linearGradient id="vineGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#14532d" />
            <stop offset="55%" stopColor="#15803d" />
            <stop offset="100%" stopColor="#4ade80" />
          </linearGradient>
          <filter id="vineShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="5" stdDeviation="3" floodColor="#14532d" floodOpacity="0.18" />
          </filter>
        </defs>

        {branches.map((leaves, bIdx) => {
          const delays = ['0s', '0.7s', '1.4s'];
          return (
            <g key={bIdx} className="animate-sway-gentle" style={{ animationDelay: delays[bIdx] }}>
              <path
                d={`M ${leaves[0].startX},0 Q ${leaves[Math.floor(leaves.length / 2)].x * 1.15},${leaves[Math.floor(leaves.length / 2)].y} ${leaves[leaves.length - 1].x},${leaves[leaves.length - 1].y}`}
                fill="none"
                stroke="url(#stemGradient)"
                strokeWidth="2.4"
                opacity="0.78"
              />
              {leaves.map((leaf, lIdx) => (
                <path
                  key={lIdx}
                  d="M 0,0 C 10,-12 22,-8 25,0 C 22,8 10,12 0,0"
                  fill={leaf.fill}
                  stroke={leaf.stroke}
                  strokeWidth="0.5"
                  style={{ filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.18))' }}
                  transform={`translate(${leaf.x}, ${leaf.y}) rotate(${leaf.angle}) scale(${leaf.scale * 0.9})`}
                />
              ))}
            </g>
          );
        })}

        <path
          d="M 20,240 C 105,195 165,260 250,226 C 285,212 305,210 323,218"
          fill="none"
          stroke="url(#vineGradient)"
          strokeWidth="8"
          strokeLinecap="round"
          filter="url(#vineShadow)"
          className={`creeper-vine creeper-vine-push ${isPushing ? 'active' : ''} ${isPulling ? 'reverse' : ''}`}
        />
        <path
          d="M 318,218 C 336,213 351,224 352,241"
          fill="none"
          stroke="url(#vineGradient)"
          strokeWidth="5"
          strokeLinecap="round"
          className={`creeper-vine creeper-vine-hook ${isPushing ? 'active' : ''} ${isPulling ? 'reverse' : ''}`}
        />
        <path
          d="M 318,218 C 336,228 342,245 333,260"
          fill="none"
          stroke="url(#vineGradient)"
          strokeWidth="5"
          strokeLinecap="round"
          className={`creeper-vine creeper-vine-hook ${isPushing ? 'active' : ''} ${isPulling ? 'reverse' : ''}`}
        />

        <path
          d="M 16,122 C 116,70 178,92 283,108 C 320,114 345,126 365,149"
          fill="none"
          stroke="url(#vineGradient)"
          strokeWidth="6"
          strokeLinecap="round"
          filter="url(#vineShadow)"
          className={`creeper-vine creeper-vine-grab ${isGrabbing ? 'active' : ''}`}
        />
        <path
          d="M 365,149 C 381,163 382,181 367,194"
          fill="none"
          stroke="url(#vineGradient)"
          strokeWidth="5"
          strokeLinecap="round"
          className={`creeper-claw top ${isGrabbing ? 'active' : ''}`}
        />
        <path
          d="M 16,338 C 115,382 190,360 285,338 C 323,329 350,313 369,289"
          fill="none"
          stroke="url(#vineGradient)"
          strokeWidth="6"
          strokeLinecap="round"
          filter="url(#vineShadow)"
          className={`creeper-vine creeper-vine-grab ${isGrabbing ? 'active' : ''}`}
        />
        <path
          d="M 369,289 C 384,275 381,255 363,244"
          fill="none"
          stroke="url(#vineGradient)"
          strokeWidth="5"
          strokeLinecap="round"
          className={`creeper-claw bottom ${isGrabbing ? 'active' : ''}`}
        />

        {[
          { x: 95, y: 214, angle: -28, scale: 0.85, show: isOut },
          { x: 188, y: 236, angle: 42, scale: 0.95, show: isOut },
          { x: 132, y: 92, angle: -42, scale: 0.82, show: isGrabbing },
          { x: 242, y: 105, angle: 28, scale: 0.95, show: isGrabbing },
          { x: 138, y: 361, angle: 42, scale: 0.82, show: isGrabbing },
          { x: 244, y: 339, angle: -28, scale: 0.95, show: isGrabbing }
        ].map((vLeaf, idx) => (
          <path
            key={idx}
            d="M 0,0 C 8,-10 18,-6 20,0 C 18,6 8,10 0,0"
            className="text-primary-500 fill-current transition-transform duration-500 origin-center"
            transform={`translate(${vLeaf.x}, ${vLeaf.y}) rotate(${vLeaf.angle}) scale(${vLeaf.show ? vLeaf.scale : 0})`}
          />
        ))}

        <foreignObject x={318} y={118} width={226} height={260}>
          <div
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            style={getCardStyle()}
            className={`relative w-[190px] bg-white p-3 rounded-lg shadow-[0_18px_42px_rgba(44,30,26,0.22)] border border-earth-100 select-none cursor-pointer group/card ${
              phase === 'pause' && !isHovered ? 'animate-float-gentle' : ''
            }`}
          >
            <div className={`absolute -left-3 top-1/2 h-7 w-7 -translate-y-1/2 rounded-full border-4 border-primary-600 bg-primary-50 shadow-sm transition-all duration-500 ${
              isOut ? 'opacity-100 scale-100' : 'opacity-0 scale-50'
            }`} />

            <div className="relative aspect-[4/3] rounded-md overflow-hidden bg-earth-50 border border-earth-100 flex items-center justify-center">
              {currentProduct && currentProduct.imageUrl ? (
                <img
                  src={currentProduct.imageUrl}
                  alt={currentProduct.name}
                  className="w-full h-full object-cover group-hover/card:scale-105 transition-transform duration-500"
                />
              ) : (
                <Sprout className="w-10 h-10 text-primary-300 animate-pulse" />
              )}

              <div className={`absolute inset-x-4 top-3 h-2 rounded-full bg-primary-500/80 transition-all duration-500 ${
                isGrabbing ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-50'
              }`} />
              <div className={`absolute inset-x-4 bottom-3 h-2 rounded-full bg-primary-700/80 transition-all duration-500 ${
                isGrabbing ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-50'
              }`} />

              <div className="absolute inset-0 bg-earth-900/60 backdrop-blur-[2px] opacity-0 group-hover/card:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center p-3 text-center">
                <p className="text-[10px] text-primary-200 uppercase font-extrabold tracking-widest mb-1">
                  Vatica Botanicals
                </p>
                <h4 className="text-white font-bold text-sm leading-tight mb-3">
                  {currentProduct && currentProduct.name}
                </h4>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    addItem(currentProduct);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-primary-500 hover:bg-primary-600 text-white rounded-md text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer"
                >
                  <ShoppingBag className="w-3.5 h-3.5" /> Add to Cart
                </button>
              </div>
            </div>

            <div className="pt-3 flex flex-col items-center text-center">
              <h3 className="font-bold text-earth-900 text-xs tracking-tight line-clamp-1">
                {currentProduct && currentProduct.name}
              </h3>
              <p className="text-primary-700 font-extrabold text-[11px] mt-0.5">
                ${currentProduct && currentProduct.price?.toFixed(2)}
              </p>
            </div>
          </div>
        </foreignObject>
      </svg>
    </div>
  );
};

const Home = () => {
  const [products, setProducts] = useState<any[]>([]);
  const addItem = useCartStore(state => state.addItem);

  useEffect(() => {
    const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const prods = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setProducts(prods);
    });
    return () => unsubscribe();
  }, []);

  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <section className="relative w-full py-24 bg-earth-50 overflow-hidden">
        <div className="container mx-auto px-4 grid md:grid-cols-2 gap-12 items-center">
          <div className="space-y-6 z-10">
            <span className="inline-block py-1 px-3 rounded-full bg-primary-100 text-primary-800 text-sm font-semibold">
              Spring Collection 2026
            </span>
            <h1 className="text-5xl md:text-7xl font-extrabold text-earth-900 leading-tight">
              Bring <span className="text-primary-600">Nature</span> <br/> Into Your Space.
            </h1>
            <p className="text-lg text-earth-700 max-w-lg">
              High-quality plant saplings, grown with care. Buy individual pieces for your home or bulk for your next big landscaping project.
            </p>
            <div className="flex gap-4 pt-4">
              <button className="px-8 py-4 bg-primary-600 text-white rounded-xl font-semibold shadow-lg shadow-primary-500/30 hover:bg-primary-700 hover:-translate-y-1 transition-all">
                Shop Now
              </button>
              <button className="px-8 py-4 bg-white text-earth-900 rounded-xl font-semibold border border-earth-200 hover:border-primary-300 hover:bg-primary-50 transition-all">
                View Wholesale
              </button>
            </div>
          </div>
          <div className="relative z-10 w-full max-w-[500px] mx-auto md:max-w-none">
            <CreeperAnimation products={products} />
          </div>
        </div>
      </section>

      {/* Real Products Section */}
      <section className="py-24 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-earth-900 mb-4">Our Curated Plants</h2>
            <p className="text-xl text-earth-600 max-w-2xl mx-auto">Sourced directly from our nurseries, these plants are ready to bring life to your space.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-8">
            {products.map(prod => (
              <div key={prod.id} className="group flex flex-col bg-white rounded-3xl border border-earth-100 overflow-hidden hover:shadow-xl hover:shadow-primary-900/5 transition-all duration-300">
                <div className="relative aspect-square overflow-hidden bg-earth-50">
                  <img 
                    src={prod.imageUrl} 
                    alt={prod.name} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                  />
                  <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm p-2 rounded-full cursor-pointer hover:bg-primary-50 transition-colors">
                    <Leaf className="w-5 h-5 text-primary-600" />
                  </div>
                </div>
                <div className="p-6 flex flex-col flex-1">
                  <h3 className="font-bold text-xl text-earth-900 mb-2">{prod.name}</h3>
                  <div className="flex items-center justify-between mt-auto pt-4">
                    <span className="text-2xl font-extrabold text-primary-700">${prod.price?.toFixed(2)}</span>
                    <button onClick={() => addItem(prod)} className="flex items-center gap-2 px-4 py-2 bg-earth-900 text-white rounded-lg font-medium hover:bg-primary-600 transition-colors cursor-pointer">
                      <ShoppingBag className="w-4 h-4" /> Add
                    </button>
                  </div>
                </div>
              </div>
            ))}
            
            {products.length === 0 && (
              <div className="col-span-full py-12 text-center text-earth-500">
                <Sprout className="w-16 h-16 mx-auto mb-4 text-earth-300" />
                <p className="text-lg">No plants currently available. Please check back later!</p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

const Vasudha = () => {
  const [location, setLocation] = useState('');
  const [issues, setIssues] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lang, setLang] = useState<'hi' | 'en'>('hi');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!location) return;
    setLoading(true);
    try {
      await addDoc(collection(db, 'vasudha_tests'), {
        location,
        issues,
        status: 'pending',
        createdAt: new Date(),
      });
      setSubmitted(true);
    } catch (err) {
      console.error("Error submitting test request:", err);
      alert("Failed to submit request.");
    } finally {
      setLoading(false);
    }
  };

  const translations = {
    en: {
      title: "Vasudha Laboratories",
      subtitle: "Soil & Ground-Water Testing Center",
      description: "Optimize your yield. Request professional lab testing for your farmland's soil and water, and receive scientific plant and fertilizer recommendations.",
      schemeBadge: "Recognized under GOI Soil Health Management Scheme & Tested with ICAR Approved Machines",
      whyTitle: "Why is Soil Testing Necessary?",
      whyText: "Just as a healthy body is essential for a good life, a healthy soil is essential for robust farming, maximum crop yield, and higher agricultural income.",
      lowCostHighProfit: "Low Cost, High Profits",
      correctSoilTesting: "Benefits of Correct Soil Testing:",
      soilBenefit1: "Significantly reduces fertilizer input costs",
      soilBenefit2: "Ensures fertilizer application in precise quantities",
      soilBenefit3: "Enhances and maintains soil fertility",
      soilBenefit4: "Boosts crop productivity as fertility improves",
      soilBenefit5: "Maximizes net agricultural profit & yield",
      waterTestingTitle: "Benefits of Ground-Water Testing:",
      waterTestingText: "Ensures optimal absorption of applied fertilizers by plants. This allows full utilization of nutrients, prevents chemical waste, and significantly increases overall crop yield.",
      perksTitle: "Why Choose Vasudha Lab?",
      perk1Title: "48-Hour Report Delivery",
      perk1Desc: "Detailed and accurate lab testing report delivered to your doorstep within 48 hours.",
      perk2Title: "Scientific Advisory",
      perk2Desc: "Fertilizer and dosage recommendations curated by certified agricultural scientists.",
      perk3Title: "Farmer Webinars",
      perk3Desc: "Regular interactive online webinars connecting farmers directly with agri-scientists from home.",
      contactTitle: "For More Information Contact",
      nurseryName: "Vatica Nursery",
      nurseryAddr: "Near Toria Bridge, Village Mawan, Ashoknagar Road, Guna (M.P.)",
      nurseryPhone: "9300910795",
      bookTitle: "Request a Farmland Test",
      farmLocLabel: "Farm Location / Address *",
      farmLocPlace: "Enter farm address, village name, or pin code",
      issuesLabel: "Current Farm Issues / Crop Type (Optional)",
      issuesPlace: "e.g. Leaves turning yellow, low yield, planning wheat sowing...",
      submitBtn: "Request Sample Pickup",
      submitting: "Submitting Request...",
      reqReceived: "Request Received Successfully!",
      reqDesc: "Our local lab agent will contact you shortly on your registered number to arrange the sample collection from your field.",
      submitAnother: "Submit Another Request",
      backToHome: "Back to Home",
    },
    hi: {
      title: "वसुधा लेबोरेटरीज",
      subtitle: "मृदा एवं भू-जल परीक्षण केंद्र",
      description: "अधिक उपज और कम लागत। अपनी कृषि भूमि की मिट्टी और पानी की वैज्ञानिक जांच करवाएं और हमारे विशेषज्ञ कृषि वैज्ञानिकों से खाद एवं फसल की सटीक सलाह प्राप्त करें।",
      schemeBadge: "भारत सरकार की मृदा स्वास्थ्य प्रबंधन स्कीम के अन्तर्गत एवं भारतीय कृषि अनुसंधान परिषद् (ICAR) द्वारा मान्यता प्राप्त मशीनों से जाँच",
      whyTitle: "मृदा परीक्षण आवश्यक क्यों है?",
      whyText: "जिस प्रकार जीवन के लिए स्वस्थ शरीर आवश्यक है, ठीक उसी प्रकार स्वस्थ खेती, अधिक उपज एवं अधिक कृषि आय के लिए मिट्टी का स्वस्थ होना भी आवश्यक है।",
      lowCostHighProfit: "कम लागत, अधिक मुनाफा",
      correctSoilTesting: "सही मृदा परीक्षण के लाभ:",
      soilBenefit1: "उर्वरक (खाद) की लागत में भारी कमी आती है",
      soilBenefit2: "सही मात्रा में उर्वरक का उपयोग सुनिश्चित होता है",
      soilBenefit3: "मिट्टी की प्राकृतिक उर्वरकता व शक्ति बढ़ती है",
      soilBenefit4: "उर्वरकता बढ़ने से फ़सल का कुल उत्पादन बढ़ता है",
      soilBenefit5: "उत्पादन बढ़ने से किसानों को अधिक शुद्ध मुनाफा होता है",
      waterTestingTitle: "भू-जल परीक्षण के लाभ:",
      waterTestingText: "मृदा में डाले गए उर्वरक का पौधे द्वारा ठीक प्रकार से अवशोषण किया जाता है, जिससे डाले गए उर्वरक का पूरा उपयोग हो पाता है और फसल उत्पादन में अप्रत्याशित वृद्धि होती है।",
      perksTitle: "वसुधा लैब से जांच कराने के फायदे:",
      perk1Title: "48 घंटे में घर बैठे रिपोर्ट",
      perk1Desc: "जांच होने के मात्र 48 घंटे के भीतर विस्तृत मृदा और पानी की रिपोर्ट सीधे आपके घर प्राप्त करें।",
      perk2Title: "कृषि वैज्ञानिक सलाह",
      perk2Desc: "जांच के आधार पर उर्वरक और फसल उपयोग के लिए कृषि वैज्ञानिकों द्वारा तैयार सुझाव पत्र पाएं।",
      perk3Title: "किसान वेबिनार सत्र",
      perk3Desc: "वसुधा लैब द्वारा आयोजित वेबिनार में भाग लें और घर बैठे कृषि वैज्ञानिकों से सीधा संवाद व चर्चा करें।",
      contactTitle: "अधिक जानकारी के लिए सम्पर्क करें",
      nurseryName: "वाटिका नर्सरी",
      nurseryAddr: "टोरिया ब्रिज के पास, ग्राम मावन, अशोकनगर रोड, गुना (म.प्र.)",
      nurseryPhone: "9300910795",
      bookTitle: "परीक्षण के लिए बुकिंग करें",
      farmLocLabel: "खेत का पता / स्थान *",
      farmLocPlace: "अपने खेत का पता, ग्राम या पिन कोड दर्ज करें",
      issuesLabel: "खेत की वर्तमान समस्याएं / फसल का नाम (वैकल्पिक)",
      issuesPlace: "जैसे: पत्तियां पीली पड़ रही हैं, पिछले सीजन में कम उपज, गेहूं बोने की योजना है...",
      submitBtn: "सैंपल पिकअप का अनुरोध करें",
      submitting: "अनुरोध भेजा जा रहा है...",
      reqReceived: "अनुरोध सफलतापूर्वक प्राप्त हुआ!",
      reqDesc: "हमारे लैब प्रतिनिधि जल्द ही मिट्टी/पानी का सैंपल एकत्र करने के लिए आपसे संपर्क करेंगे।",
      submitAnother: "एक और अनुरोध भेजें",
      backToHome: "मुख्य पृष्ठ पर जाएं",
    }
  };

  const t = translations[lang];

  return (
    <div className="min-h-screen bg-earth-50/40 pb-20">
      {/* 1. Government Accreditation & Scheme Banner */}
      <div className="bg-gradient-to-r from-primary-800 via-primary-700 to-primary-900 text-white py-3.5 px-4 shadow-md sticky top-16 z-40">
        <div className="container mx-auto flex flex-col sm:flex-row items-center justify-center gap-2 text-center">
          <div className="flex items-center gap-1.5 bg-primary-950/40 px-3 py-1 rounded-full border border-primary-500/30 text-xs sm:text-sm font-semibold tracking-wide">
            <Award className="w-4 h-4 text-amber-400 shrink-0" />
            <span>GOVT APPROVED</span>
          </div>
          <p className="text-xs sm:text-sm font-medium tracking-wide flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
            {t.schemeBadge}
          </p>
        </div>
      </div>

      {/* 2. Hero Section */}
      <div className="relative overflow-hidden bg-white border-b border-earth-100 py-16 sm:py-20">
        {/* Soft background accents */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary-100/30 rounded-full blur-3xl -z-10 translate-x-1/3 -translate-y-1/3" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-earth-100/40 rounded-full blur-2xl -z-10 -translate-x-1/3 translate-y-1/3" />

        <div className="container mx-auto px-4 max-w-5xl">
          {/* Language Switcher */}
          <div className="flex justify-end mb-8">
            <div className="bg-earth-100/80 backdrop-blur-sm p-1.5 rounded-2xl flex items-center shadow-sm border border-earth-200/50">
              <button 
                onClick={() => setLang('hi')} 
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  lang === 'hi' 
                    ? 'bg-primary-600 text-white shadow-sm' 
                    : 'text-earth-600 hover:text-primary-600'
                }`}
              >
                हिंदी
              </button>
              <button 
                onClick={() => setLang('en')} 
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  lang === 'en' 
                    ? 'bg-primary-600 text-white shadow-sm' 
                    : 'text-earth-600 hover:text-primary-600'
                }`}
              >
                English
              </button>
            </div>
          </div>

          <div className="text-center max-w-3xl mx-auto space-y-6">
            <div className="inline-flex p-4 bg-primary-50 rounded-3xl border border-primary-100 shadow-inner mb-2 animate-bounce duration-1000">
              <Droplets className="w-10 h-10 text-primary-600" />
            </div>
            <h1 className="text-4xl sm:text-6xl font-extrabold text-earth-900 tracking-tight leading-none">
              {t.title}
            </h1>
            <h2 className="text-2xl sm:text-3.5xl font-bold text-primary-700 tracking-tight">
              {t.subtitle}
            </h2>
            <p className="text-lg sm:text-xl text-earth-600 font-medium leading-relaxed">
              {t.description}
            </p>
          </div>
        </div>
      </div>

      {/* 3. Core Marketing & Why Test Section */}
      <div className="container mx-auto px-4 max-w-5xl py-12 sm:py-16">
        <div className="grid md:grid-cols-12 gap-8 items-stretch">
          
          {/* Why Test Card */}
          <div className="md:col-span-8 bg-white border border-earth-100 rounded-3xl p-8 shadow-sm flex flex-col justify-between relative overflow-hidden group hover:shadow-md transition-shadow">
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary-50 rounded-bl-[100px] -z-10 group-hover:scale-110 transition-transform" />
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary-50 border border-primary-100 text-primary-700 text-sm font-bold">
                <HelpCircle className="w-4 h-4" />
                <span>{t.whyTitle}</span>
              </div>
              <p className="text-lg sm:text-xl text-earth-800 font-medium leading-relaxed pt-2">
                "{t.whyText}"
              </p>
            </div>

            {/* Low Cost, High Profit Badge */}
            <div className="mt-8 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-2xl p-4 sm:p-5 flex items-center justify-between shadow-sm">
              <div className="space-y-1">
                <span className="text-xs uppercase font-extrabold tracking-widest text-amber-100">Our Motto</span>
                <h4 className="text-xl sm:text-2xl font-extrabold tracking-tight">{t.lowCostHighProfit}</h4>
              </div>
              <Sprout className="w-10 h-10 text-white opacity-90 shrink-0" />
            </div>
          </div>

          {/* Graphical/Illustrative Callout Card */}
          <div className="md:col-span-4 bg-gradient-to-b from-primary-650 to-primary-800 text-white rounded-3xl p-8 shadow-sm flex flex-col justify-between relative overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(255,255,255,0.15),transparent)] pointer-events-none" />
            <div className="space-y-4">
              <h3 className="text-2xl font-bold tracking-tight">वसुधा प्रयोगशाला</h3>
              <p className="text-sm text-primary-100/90 leading-relaxed font-medium">
                स्वस्थ मृदा से ही समृद्ध किसान बनता है। आज ही अपने खेत की मिट्टी और कुएं/ट्यूबवेल के पानी की जांच बुक करें।
              </p>
            </div>
            
            {/* Visual Mini Diagram representing Testing */}
            <div className="mt-8 flex items-center gap-4 bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10">
              <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center text-emerald-300 font-bold shrink-0">
                pH
              </div>
              <div className="text-left">
                <div className="text-xs font-semibold text-primary-200">NPK Levels</div>
                <div className="text-sm font-bold text-white">Full Micro-Nutrients</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Soil & Water Benefits (Comparison / Lists) */}
      <div className="container mx-auto px-4 max-w-5xl pb-16">
        <div className="grid md:grid-cols-2 gap-8">
          
          {/* Soil Benefits Card */}
          <div className="bg-white border border-earth-100 rounded-3xl p-8 shadow-sm space-y-6 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-primary-50 border border-primary-100 flex items-center justify-center text-primary-600 shrink-0">
                <Sprout className="w-6 h-6" />
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-earth-900 tracking-tight">
                {t.correctSoilTesting}
              </h3>
            </div>
            
            <ul className="space-y-4">
              {[t.soilBenefit1, t.soilBenefit2, t.soilBenefit3, t.soilBenefit4, t.soilBenefit5].map((benefit, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <div className="mt-1 w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
                    <Check className="w-3.5 h-3.5 font-bold" />
                  </div>
                  <span className="text-earth-700 font-semibold text-base leading-snug">
                    {benefit}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Water Benefits Card */}
          <div className="bg-white border border-earth-100 rounded-3xl p-8 shadow-sm space-y-6 hover:shadow-md transition-shadow flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0">
                  <Droplets className="w-6 h-6" />
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-earth-900 tracking-tight">
                  {t.waterTestingTitle}
                </h3>
              </div>
              <p className="text-earth-700 font-semibold text-base leading-relaxed bg-blue-50/40 border border-blue-100/50 rounded-2xl p-5">
                {t.waterTestingText}
              </p>
            </div>

            {/* Quick Scientific Note */}
            <div className="mt-6 flex items-center gap-3 text-xs sm:text-sm text-earth-500 font-medium bg-earth-50 p-3 rounded-xl border border-earth-100/50">
              <span className="font-extrabold text-blue-600">H₂O + Soil</span>
              <span>Water quality determines fertilizer solubility & plant root absorption efficiency.</span>
            </div>
          </div>

        </div>
      </div>

      {/* 5. Vasudha Lab Perks Section */}
      <div className="bg-white border-y border-earth-100 py-16 sm:py-20">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-earth-900 tracking-tight">
              {t.perksTitle}
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            
            {/* Perk 1: 48h Report */}
            <div className="bg-earth-50/50 border border-earth-100 rounded-3xl p-6 sm:p-8 space-y-4 hover:bg-white hover:shadow-lg hover:shadow-earth-950/5 transition-all">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-600 shrink-0">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-earth-900 tracking-tight">
                {t.perk1Title}
              </h3>
              <p className="text-sm sm:text-base text-earth-600 font-medium leading-relaxed">
                {t.perk1Desc}
              </p>
            </div>

            {/* Perk 2: Scientific Advisory */}
            <div className="bg-earth-50/50 border border-earth-100 rounded-3xl p-6 sm:p-8 space-y-4 hover:bg-white hover:shadow-lg hover:shadow-earth-950/5 transition-all">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-600 shrink-0">
                <UserCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-earth-900 tracking-tight">
                {t.perk2Title}
              </h3>
              <p className="text-sm sm:text-base text-earth-600 font-medium leading-relaxed">
                {t.perk2Desc}
              </p>
            </div>

            {/* Perk 3: Webinar Session */}
            <div className="bg-earth-50/50 border border-earth-100 rounded-3xl p-6 sm:p-8 space-y-4 hover:bg-white hover:shadow-lg hover:shadow-earth-950/5 transition-all">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-600 shrink-0">
                <Video className="w-6 h-6" />
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-earth-900 tracking-tight">
                {t.perk3Title}
              </h3>
              <p className="text-sm sm:text-base text-earth-600 font-medium leading-relaxed">
                {t.perk3Desc}
              </p>
            </div>

          </div>
        </div>
      </div>

      {/* 6. Form and Contact Hub */}
      <div className="container mx-auto px-4 max-w-5xl py-16 sm:py-20">
        <div className="grid md:grid-cols-12 gap-8 items-start">
          
          {/* Booking Form Card */}
          <div className="md:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-earth-100 shadow-sm relative overflow-hidden">
            {submitted ? (
              <div className="text-center py-12 animate-in fade-in zoom-in duration-500 space-y-6">
                <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center mx-auto shadow-inner border border-emerald-100">
                  <CheckCircle2 className="w-10 h-10 text-emerald-500" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-2xl font-bold text-earth-900">{t.reqReceived}</h3>
                  <p className="text-earth-600 max-w-md mx-auto leading-relaxed font-semibold">
                    {t.reqDesc}
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
                  <button 
                    onClick={() => { setSubmitted(false); setLocation(''); setIssues(''); }} 
                    className="px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-2xl font-bold shadow-md hover:-translate-y-0.5 transition-all cursor-pointer"
                  >
                    {t.submitAnother}
                  </button>
                  <Link 
                    to="/" 
                    className="px-6 py-3 bg-white border border-earth-200 text-earth-700 hover:bg-earth-50 rounded-2xl font-bold hover:-translate-y-0.5 transition-all inline-block"
                  >
                    {t.backToHome}
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div>
                  <h3 className="text-2xl font-extrabold text-earth-900 tracking-tight">{t.bookTitle}</h3>
                  <p className="text-sm text-earth-500 font-medium">Book lab collection right from your home or field.</p>
                </div>
                
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="space-y-1.5">
                    <label className="block text-sm font-bold text-earth-700">{t.farmLocLabel}</label>
                    <div className="relative">
                      <input 
                        type="text" 
                        required
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        className="w-full px-4 py-3.5 rounded-2xl border border-earth-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none bg-earth-50/30 text-earth-900 placeholder-earth-400 font-medium text-base transition-all" 
                        placeholder={t.farmLocPlace}
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-1.5">
                    <label className="block text-sm font-bold text-earth-700">{t.issuesLabel}</label>
                    <textarea 
                      value={issues}
                      onChange={(e) => setIssues(e.target.value)}
                      className="w-full px-4 py-3.5 rounded-2xl border border-earth-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none bg-earth-50/30 text-earth-900 placeholder-earth-400 font-medium text-base transition-all" 
                      rows={4} 
                      placeholder={t.issuesPlace}
                    ></textarea>
                  </div>
                  
                  <button 
                    disabled={loading}
                    type="submit" 
                    className="w-full py-4 bg-primary-600 hover:bg-primary-700 text-white rounded-2xl font-bold text-lg shadow-lg shadow-primary-600/10 hover:shadow-primary-600/20 active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {loading ? t.submitting : t.submitBtn}
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* Contact Details Card (Vatica Nursery) */}
          <div className="md:col-span-5 bg-earth-800 text-white rounded-3xl p-6 sm:p-8 shadow-sm space-y-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-40 h-40 bg-white/5 rounded-bl-[150px] pointer-events-none" />
            
            <div className="space-y-2">
              <span className="text-xs uppercase font-extrabold tracking-widest text-primary-300">
                {t.contactTitle}
              </span>
              <h3 className="text-3xl font-extrabold tracking-tight">
                {t.nurseryName}
              </h3>
            </div>

            <div className="space-y-5 pt-2">
              {/* Address Row */}
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-primary-300 shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <div className="text-xs font-bold text-earth-300">Location / Address</div>
                  <p className="text-sm sm:text-base font-semibold leading-relaxed pt-0.5">
                    {t.nurseryAddr}
                  </p>
                </div>
              </div>

              {/* Mobile Phone Row */}
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-primary-300 shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <div className="text-xs font-bold text-earth-300">Mobile / WhatsApp</div>
                  <a 
                    href={`tel:${t.nurseryPhone}`}
                    className="block text-lg sm:text-xl font-bold tracking-tight text-white hover:text-primary-300 hover:underline transition-colors pt-0.5"
                  >
                    +91 {t.nurseryPhone}
                  </a>
                </div>
              </div>
            </div>

            {/* Graphic Badge representing Guna Location */}
            <div className="mt-8 bg-white/5 border border-white/10 rounded-2xl p-4 flex items-center justify-between">
              <div className="text-left">
                <div className="text-xs font-semibold text-primary-200">Farmland Specialist</div>
                <div className="text-sm font-bold text-white">Vatica Nursery Guna (M.P.)</div>
              </div>
              <div className="px-3 py-1 bg-primary-600/30 rounded-lg text-xs font-extrabold text-primary-300 uppercase">
                Est. 2026
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

const Admin = () => {
  const { user } = useAuthStore();
  const [products, setProducts] = useState<any[]>([]);
  const [newProductName, setNewProductName] = useState('');
  const [newProductPrice, setNewProductPrice] = useState('');
  
  const [isDragging, setIsDragging] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const prods = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setProducts(prods);
    });
    return () => unsubscribe();
  }, []);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProductName || !newProductPrice) return;
    
    setUploading(true);
    let imageUrl = "https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?auto=format&fit=crop&q=80&w=200"; // fallback

    try {
      if (imageFile) {
        const storageRef = ref(storage, `products/${Date.now()}_${imageFile.name}`);
        const uploadTask = await uploadBytesResumable(storageRef, imageFile);
        imageUrl = await getDownloadURL(uploadTask.ref);
      }

      await addDoc(collection(db, 'products'), {
        name: newProductName,
        price: parseFloat(newProductPrice),
        createdAt: new Date(),
        imageUrl
      });
      setNewProductName('');
      setNewProductPrice('');
      setImageFile(null);
      setImagePreview(null);
    } catch (err) {
      console.error("Error adding document: ", err);
      alert("Failed to add product. Check console.");
    } finally {
      setUploading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-earth-50 p-8 flex items-center justify-center">
        <div className="bg-white p-12 rounded-3xl text-center max-w-md shadow-sm border border-earth-100">
          <LayoutDashboard className="w-16 h-16 text-primary-600 mx-auto mb-6" />
          <h2 className="text-2xl font-bold text-earth-900 mb-4">Admin Access Required</h2>
          <button onClick={() => useAuthStore.getState().setGuestMode(false)} className="px-8 py-4 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 transition-colors w-full cursor-pointer">
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-earth-50 p-8">
      <div className="max-w-6xl mx-auto bg-white rounded-3xl shadow-sm border border-earth-100 overflow-hidden min-h-[80vh] flex">
        {/* Admin Sidebar */}
        <div className="w-64 border-r border-earth-100 p-6 space-y-6">
          <div className="font-bold text-xl text-earth-900 flex items-center gap-2">
            <LayoutDashboard className="h-6 w-6 text-primary-600" /> Admin
          </div>
          <nav className="space-y-2">
            <a href="#" className="block px-4 py-2 rounded-lg bg-primary-50 text-primary-700 font-medium">Inventory</a>
            <a href="#" className="block px-4 py-2 rounded-lg text-earth-600 hover:bg-earth-50">Orders (Kanban)</a>
            <a href="#" className="block px-4 py-2 rounded-lg text-earth-600 hover:bg-earth-50">Vasudha Lab</a>
          </nav>
        </div>
        
        {/* Admin Content */}
        <div className="flex-1 p-8 overflow-y-auto max-h-[80vh]">
          <h2 className="text-3xl font-bold text-earth-900 mb-8">Manage Inventory</h2>
          
          <div 
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-2xl p-12 text-center transition-colors cursor-pointer mb-8 relative overflow-hidden h-64 flex flex-col items-center justify-center ${
              isDragging ? 'bg-primary-50 border-primary-400' : 'bg-earth-50 border-earth-200 hover:bg-earth-100'
            }`}
          >
            {imagePreview ? (
              <div className="absolute inset-0">
                <img src={imagePreview} alt="Preview" className="w-full h-full object-contain bg-earth-900/5 backdrop-blur-sm" />
                <div className="absolute inset-0 bg-earth-900/40 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                  <p className="text-white font-medium">Drop another image to replace</p>
                </div>
              </div>
            ) : (
              <>
                <div className="mx-auto w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-sm mb-4">
                  <UploadCloud className="h-8 w-8 text-primary-600" />
                </div>
                <h3 className="font-semibold text-lg text-earth-800">Drag & Drop new plant photos here</h3>
                <p className="text-earth-500 text-sm mt-1">Automatic resizing and optimization will be applied.</p>
              </>
            )}
          </div>
          
          {/* CMS Form */}
          <form onSubmit={handleAddProduct} className="bg-white border border-earth-200 rounded-2xl p-6 mb-8 flex gap-4 items-end">
            <div className="flex-1">
              <label className="block text-sm font-medium text-earth-700 mb-1">Plant Name</label>
              <input value={newProductName} onChange={e => setNewProductName(e.target.value)} className="px-4 py-3 rounded-xl border border-earth-200 outline-none w-full focus:border-primary-500 focus:ring-1 focus:ring-primary-500" placeholder="e.g. Monstera Deliciosa" />
            </div>
            <div className="w-48">
              <label className="block text-sm font-medium text-earth-700 mb-1">Retail Price ($)</label>
              <input type="number" step="0.01" value={newProductPrice} onChange={e => setNewProductPrice(e.target.value)} className="px-4 py-3 rounded-xl border border-earth-200 outline-none w-full focus:border-primary-500 focus:ring-1 focus:ring-primary-500" placeholder="29.99" />
            </div>
            <button disabled={uploading} type="submit" className="px-6 py-3 bg-primary-600 text-white rounded-xl font-semibold hover:bg-primary-700 flex items-center gap-2 disabled:opacity-50 cursor-pointer">
              <Plus className="w-5 h-5" /> {uploading ? 'Saving...' : 'Add Product'}
            </button>
          </form>

          {/* Product List */}
          <div>
            <h3 className="font-bold text-xl text-earth-900 mb-4">Current Products ({products.length})</h3>
            <div className="space-y-3">
              {products.map(prod => (
                <div key={prod.id} className="flex items-center gap-4 bg-white border border-earth-100 p-4 rounded-xl shadow-sm">
                  <img src={prod.imageUrl} alt={prod.name} className="w-12 h-12 rounded-lg object-cover" />
                  <div className="flex-1">
                    <h4 className="font-semibold text-earth-900">{prod.name}</h4>
                    <p className="text-sm text-earth-500">${prod.price?.toFixed(2)}</p>
                  </div>
                </div>
              ))}
              {products.length === 0 && (
                <div className="text-earth-500 text-center py-8">No products found. Add one above!</div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

const CartDrawer = () => {
  const { isOpen, toggleCart, items, updateQuantity, removeItem, getCartTotal } = useCartStore();
  const { user } = useAuthStore();

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 bg-earth-900/20 backdrop-blur-sm z-50 transition-opacity" onClick={toggleCart} />
      <div className="fixed inset-y-0 right-0 w-full md:w-[400px] bg-white shadow-2xl z-50 flex flex-col transform transition-transform">
        <div className="p-6 border-b border-earth-100 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-earth-900">Your Cart</h2>
          <button onClick={toggleCart} className="p-2 hover:bg-earth-50 rounded-full transition-colors cursor-pointer">
            <X className="w-6 h-6 text-earth-500" />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {items.length === 0 ? (
            <div className="text-center text-earth-500 py-12">
              <ShoppingBag className="w-16 h-16 mx-auto mb-4 text-earth-300" />
              <p>Your cart is empty.</p>
            </div>
          ) : (
            items.map(item => (
              <div key={item.id} className="flex gap-4">
                <img src={item.imageUrl} alt={item.name} className="w-20 h-20 rounded-xl object-cover bg-earth-50" />
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <h4 className="font-semibold text-earth-900 line-clamp-1">{item.name}</h4>
                    <p className="text-primary-700 font-medium">${item.price.toFixed(2)}</p>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center gap-3 bg-earth-50 rounded-lg px-2 py-1">
                      <button onClick={() => updateQuantity(item.id, item.quantity - 1)} className="p-1 hover:text-primary-600 transition-colors cursor-pointer">
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="font-medium text-sm w-4 text-center">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="p-1 hover:text-primary-600 transition-colors cursor-pointer">
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                    <button onClick={() => removeItem(item.id)} className="p-2 text-red-400 hover:text-red-600 transition-colors rounded-full hover:bg-red-50 cursor-pointer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="p-6 border-t border-earth-100 bg-earth-50">
            <div className="flex items-center justify-between mb-4">
              <span className="text-earth-600 font-medium">Subtotal</span>
              <span className="text-xl font-bold text-earth-900">${getCartTotal().toFixed(2)}</span>
            </div>
            <button 
              onClick={() => {
                if (!user) {
                  useAuthStore.getState().setGuestMode(false);
                } else {
                  alert('Proceeding to checkout securely for ' + (user.email || user.phoneNumber));
                }
              }}
              className="w-full py-4 bg-primary-600 text-white rounded-xl font-bold text-lg hover:bg-primary-700 transition-colors shadow-lg shadow-primary-600/20 cursor-pointer"
            >
              Checkout Securely
            </button>
          </div>
        )}
      </div>
    </>
  );
};

import { AuthPage } from './AuthPage';

function App() {
  const setUser = useAuthStore(state => state.setUser);
  const { user, guestMode } = useAuthStore();
  const [authChecking, setAuthChecking] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setAuthChecking(false);
    });
    return () => unsubscribe();
  }, [setUser]);

  if (authChecking) {
    return <div className="min-h-screen flex items-center justify-center bg-white"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600"></div></div>;
  }

  // If no user and not in guest mode, show the full screen Auth Page
  if (!user && !guestMode) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="*" element={<AuthPage />} />
        </Routes>
      </BrowserRouter>
    );
  }

  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col font-sans relative">
        <Navbar />
        <main className="flex-grow">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/vasudha" element={<Vasudha />} />
            <Route path="/admin" element={<Admin />} />
          </Routes>
        </main>
        <CartDrawer />
      </div>
    </BrowserRouter>
  );
}

export default App;
