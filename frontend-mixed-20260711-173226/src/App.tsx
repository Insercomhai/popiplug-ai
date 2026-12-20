import React, { useState, useEffect, useRef } from "react";
import {
  Sparkles,
  Search,
  Compass,
  Hammer,
  Image as ImageIcon,
  MessageSquare,
  RefreshCw,
  Copy,
  Download,
  Share2,
  Trash2,
  Eye,
  Heart,
  User,
  Sliders,
  ChevronRight,
  Maximize2,
  Check,
  Zap,
  Info,
  X,
  Upload,
  Scissors,
  ArrowRight,
  Loader2,
  Sparkle,
  ImagePlay,
  Cpu,
  Globe,
  LayoutGrid,
  Bot,
  Video,
  Layers,
  GitBranch,
  FileText,
  GraduationCap,
  Music,
  Crown,
  ChevronDown,
  BookOpen,
  Smartphone,
  Volume2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { AppTab, Artwork, ChatMessage, GeneratorSettings } from "./types";

export default function App() {
  // Tabs & Navigation State
  const [activeTab, setActiveTab] = useState<AppTab>(AppTab.DISCOVER);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Todos");

  // SeaArt Landing-specific State
  const [promoBannerOpen, setPromoBannerOpen] = useState(true);
  const [hoveredMenu, setHoveredMenu] = useState<string | null>(null);
  const [currentSearchCategory, setCurrentSearchCategory] = useState("Tudo");
  const [searchFilterOpen, setSearchFilterOpen] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState("Português (Brasil)");
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false);
  const [vipMenuOpen, setVipMenuOpen] = useState(false);
  const [criarMenuOpen, setCriarMenuOpen] = useState(false);
  const [promptBoxTab, setPromptBoxTab] = useState<"video" | "image" | "agent">("image");
  const [sandboxPrompt, setSandboxPrompt] = useState("");
  const [todayCreateTab, setTodayCreateTab] = useState<"image" | "video" | "model">("image");
  const [selectedModelBadge, setSelectedModelBadge] = useState("Veo");
  
  // Artworks and State
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [selectedArtwork, setSelectedArtwork] = useState<Artwork | null>(null);
  const [isLoadingArtworks, setIsLoadingArtworks] = useState(false);
  const [popiEnergy, setPopiEnergy] = useState(120);

  // Generator State
  const [settings, setSettings] = useState<GeneratorSettings>({
    prompt: "",
    negativePrompt: "deformed, bad hands, blurry, low resolution, signatures, watermarks, duplicate, worst quality, plastic look, cartoonish style",
    aspectRatio: "1:1",
    model: "POPIPLUG v2.5 Cybernetic",
    category: "Cyberpunk",
    upscaler: false,
    steps: 25,
    cfgScale: 7.5
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [loadingMsg, setLoadingMsg] = useState("");
  const [lastGeneratedArt, setLastGeneratedArt] = useState<Artwork | null>(null);

  // Tools Tab Extra States
  const [selectedTool, setSelectedTool] = useState<"bg-remove" | "face-swap" | "upscale">("bg-remove");
  
  // Background Remover States
  const [bgInputImage, setBgInputImage] = useState<string | null>(null);
  const [bgIsProcessing, setBgIsProcessing] = useState(false);
  const [bgResultUrl, setBgResultUrl] = useState<string | null>(null);

  // Face Swap States
  const [swapTargetImage, setSwapTargetImage] = useState<string | null>(null);
  const [swapFaceImage, setSwapFaceImage] = useState<string | null>(null);
  const [swapIsProcessing, setSwapIsProcessing] = useState(false);
  const [swapResultUrl, setSwapResultUrl] = useState<string | null>(null);

  // Upscale States
  const [upscaleInputImage, setUpscaleInputImage] = useState<string | null>(null);
  const [upscaleIsProcessing, setUpscaleIsProcessing] = useState(false);
  const [upscaleResultUrl, setUpscaleResultUrl] = useState<string | null>(null);
  const [upscaleComparisonSlider, setUpscaleComparisonSlider] = useState(50);

  // Prompt Enhancer loading state
  const [isEnhancingPrompt, setIsEnhancingPrompt] = useState(false);

  // Chat Buddy State
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "Olá! Eu sou o **PopiBuddy**, seu consultor e co-piloto oficial de Prompts na POPIPLUG AI. ✨\n\nComo posso te ajudar hoje? Posso te sugerir termos de câmeras profissionais, converter suas ideias em prompts estendidos de alta definição ou te dar ideias incríveis de combinações nos tons em azul e roxo da plataforma! Experimente me perguntar algo or digite um conceito para eu aprimorar.",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    }
  ]);
  const [chatInputValue, setChatInputValue] = useState("");
  const [chatIsTyping, setChatIsTyping] = useState(false);

  // Notifications feedback State
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedPromptId, setCopiedPromptId] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Fetch initial artworks
  const fetchArtworks = async () => {
    setIsLoadingArtworks(true);
    try {
      const res = await fetch("/api/artworks");
      const resJson = await res.json();
      if (resJson.success) {
        setArtworks(resJson.data);
      }
    } catch (err) {
      console.error("Failed to fetch artworks:", err);
    } finally {
      setIsLoadingArtworks(false);
    }
  };

  useEffect(() => {
    fetchArtworks();
  }, []);

  // Scroll to bottom helper for chat
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatMessages, chatIsTyping]);

  // Show Toast notification template
  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    triggerToast(`${label} copiado com sucesso!`);
  };

  // AI Prompt Enhancer action
  const handleEnhancePrompt = async () => {
    if (!settings.prompt.trim()) {
      triggerToast("Por favor, digite um prompt simples primeiro para otimizarmos!");
      return;
    }
    setIsEnhancingPrompt(true);
    try {
      const res = await fetch("/api/prompt/enhance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: settings.prompt, style: settings.category })
      });
      const data = await res.json();
      if (data.success) {
        setSettings(prev => ({
          ...prev,
          prompt: data.enhanced,
          negativePrompt: data.negative_prompt
        }));
        triggerToast("Prompt super otimizado pelo Gemini! ✨");
      }
    } catch (err) {
      console.error(err);
      triggerToast("Erro ao otimizar prompt com a inteligência artificial.");
    } finally {
      setIsEnhancingPrompt(false);
    }
  };

  // Click on Discover card to load settings in generator - remix
  const handleRemix = (artwork: Artwork) => {
    setSettings(prev => ({
      ...prev,
      prompt: artwork.prompt,
      negativePrompt: artwork.negativePrompt || prev.negativePrompt,
      aspectRatio: artwork.aspectRatio,
      model: artwork.model,
      category: artwork.category
    }));
    setActiveTab(AppTab.GENERATE);
    triggerToast("Configurações importadas! Pronto para recriar no Criador ✨");
  };

  // Generate Image Flow
  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings.prompt.trim()) {
      triggerToast("Você precisa escrever uma ideia no prompt!");
      return;
    }

    if (popiEnergy < 2) {
      triggerToast("Erro: PopiEnergy insuficiente. Recarregue clicando no status!");
      return;
    }

    setIsGenerating(true);
    setGenerationProgress(5);
    setLoadingMsg("Carregando motor criativo POPIPLUG AI...");

    // Simulate progress ticks with varying, high-quality portuguese progression logs
    const msgIntervals = [
      { p: 15, m: "Sintonizando rede neural azul-violeta..." },
      { p: 35, m: "Calculando geometria fractal e proporção de aspecto..." },
      { p: 55, m: "Otimizando difusão com Gemini e Imagen..." },
      { p: 75, m: "Removendo ruído e aplicando tons neon cintilantes..." },
      { p: 90, m: "Renderizando detalhes e texturas Ultra-HD..." },
      { p: 100, m: "Finalizado!" }
    ];

    let currentTick = 5;
    const progressTimer = setInterval(() => {
      currentTick += Math.floor(Math.random() * 8) + 3;
      if (currentTick >= 95) currentTick = 95;
      setGenerationProgress(currentTick);
      
      const currentMsg = msgIntervals.find(item => currentTick <= item.p);
      if (currentMsg) {
        setLoadingMsg(currentMsg.m);
      }
    }, 400);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: settings.prompt,
          negativePrompt: settings.negativePrompt,
          aspectRatio: settings.aspectRatio,
          model: settings.model,
          category: settings.category
        })
      });
      const resJson = await res.json();
      clearInterval(progressTimer);

      if (resJson.success) {
        setGenerationProgress(100);
        setLoadingMsg("Arte POPIPLUG gerada com sucesso!");
        setTimeout(() => {
          setArtworks(prev => [resJson.data, ...prev]);
          setLastGeneratedArt(resJson.data);
          setPopiEnergy(prev => Math.max(0, prev - 2));
          setIsGenerating(false);
          triggerToast("Sua arte futurista se materializou! ✨");
        }, 600);
      } else {
        clearInterval(progressTimer);
        setIsGenerating(false);
        triggerToast("Houve um problema na geração.");
      }
    } catch (err) {
      console.error(err);
      clearInterval(progressTimer);
      setIsGenerating(false);
      triggerToast("Houve um erro técnico de rede ao gerar.");
    }
  };

  // Chat Buddy Submit
  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInputValue.trim()) return;

    const userMsg: ChatMessage = {
      id: "user-" + Date.now(),
      role: "user",
      content: chatInputValue,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };

    setChatMessages(prev => [...prev, userMsg]);
    const sendText = chatInputValue;
    setChatInputValue("");
    setChatIsTyping(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...chatMessages, userMsg].map(msg => ({
            role: msg.role,
            content: msg.content
          }))
        })
      });
      const data = await response.json();
      
      setChatMessages(prev => [
        ...prev,
        {
          id: "assistant-" + Date.now(),
          role: "assistant",
          content: data.text,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        }
      ]);
    } catch (err) {
      console.error(err);
      setChatMessages(prev => [
        ...prev,
        {
          id: "err-" + Date.now(),
          role: "assistant",
          content: "Opa, as frequências quânticas oscilaram mas continuo aqui para te auxiliar. Tente enviar de novo o comando!",
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        }
      ]);
    } finally {
      setChatIsTyping(false);
    }
  };

  // Background removal simulation
  const handleRemoveBackground = async () => {
    if (!bgInputImage) return;
    setBgIsProcessing(true);
    try {
      const response = await fetch("/api/tools/remove-bg", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: bgInputImage })
      });
      const data = await response.json();
      if (data.success) {
        setTimeout(() => {
          setBgResultUrl(data.resultUrl);
          setBgIsProcessing(false);
          setPopiEnergy(prev => Math.max(0, prev - 1));
          triggerToast("Sucesso! Recorte de fundo gerado com canal alfa transparente.");
        }, 1800);
      }
    } catch (err) {
      setBgIsProcessing(false);
      triggerToast("Erro no processamento do removedor.");
    }
  };

  // Face swap simulation
  const handleFaceSwapAction = async () => {
    if (!swapTargetImage || !swapFaceImage) return;
    setSwapIsProcessing(true);
    try {
      const response = await fetch("/api/tools/face-swap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceImage: swapTargetImage, faceImage: swapFaceImage })
      });
      const data = await response.json();
      if (data.success) {
        setTimeout(() => {
          setSwapResultUrl(data.resultUrl);
          setSwapIsProcessing(false);
          setPopiEnergy(prev => Math.max(0, prev - 3));
          triggerToast("Fusão Completa! Novo rosto aplicado e refinado.");
        }, 2500);
      }
    } catch (err) {
      setSwapIsProcessing(false);
      triggerToast("Erro ao processar fusão quântica de faces.");
    }
  };

  // Upscale simulation
  const handleUpscaleAction = async () => {
    if (!upscaleInputImage) return;
    setUpscaleIsProcessing(true);
    try {
      setTimeout(() => {
        setUpscaleResultUrl(upscaleInputImage);
        setUpscaleIsProcessing(false);
        setPopiEnergy(prev => Math.max(0, prev - 1));
        triggerToast("Restauração Concluída para 4K Ultra-HD!");
      }, 2000);
    } catch (err) {
      setUpscaleIsProcessing(false);
      triggerToast("Upscaler temporariamente indisponível.");
    }
  };

  // Template select helpers for Tools Tab so users don't have to upload themselves files
  const bgTemplates = [
    "https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&q=80&w=400",
    "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=400",
    "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&q=80&w=400"
  ];

  const faceSwapTargets = [
    "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=400", // explorer
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400"  // woman
  ];

  const faceSwapFaces = [
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400", // male face
    "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=400"  // female face
  ];

  const handleLikes = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setArtworks(prev => prev.map(art => {
      if (art.id === id) {
        return { ...art, likes: art.likes + 1 };
      }
      return art;
    }));
    triggerToast("Marcado como amado! ❤️");
  };

  // Filters calculation
  const filteredArtworks = artworks.filter(art => {
    const matchesSearch = art.prompt.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (art.model && art.model.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = selectedCategory === "Todos" || art.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categoryPresets = ["Todos", "Cyberpunk", "Anime", "Realistic", "Fantasy", "Architecture"];

  return (
    <div className="min-h-screen bg-[#06040f] font-sans text-slate-100 flex flex-col overflow-hidden relative selection:bg-purple-600/30 selection:text-white">
      {/* 🌌 DYNAMIC PREMIUM AURORA & GLOW BACKGROUND SYSTEM */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none select-none z-0">
        {/* Deep space radial noise/glowing base mesh */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(139,92,246,0.06)_0%,rgba(6,4,15,0)_70%)]" />
        
        {/* Elegant dotted tech-grid overlay */}
        <div className="absolute inset-0 modern-grid-bg opacity-[0.65]" />
        
        {/* Exquisite Top Border Glow Flare */}
        <div className="absolute top-0 left-0 right-0 h-[1.5px] tech-glow-line" />
        
        {/* Dynamic breathing nebula - Deep Cosmic Purple */}
        <motion.div
          animate={{
            x: [0, 40, -25, 0],
            y: [0, -35, 30, 0],
            scale: [1, 1.15, 0.92, 1],
            rotate: [0, 15, -15, 0]
          }}
          transition={{
            duration: 25,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="absolute top-[-10%] left-[-10%] w-[55vw] h-[55vw] rounded-full bg-[radial-gradient(circle,rgba(114,46,209,0.14)_0%,rgba(0,0,0,0)_70%)] blur-[100px]"
        />

        {/* Dynamic breathing nebula - Cyberpunk Electric Blue */}
        <motion.div
          animate={{
            x: [0, -45, 35, 0],
            y: [0, 35, -25, 0],
            scale: [1, 1.2, 0.88, 1],
            rotate: [0, -20, 20, 0]
          }}
          transition={{
            duration: 32,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="absolute bottom-[-15%] right-[2%] w-[50vw] h-[50vw] rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.12)_0%,rgba(0,0,0,0)_65%)] blur-[90px]"
        />

        {/* Dynamic soft pink/magenta accent nebula for vibrant contrast */}
        <motion.div
          animate={{
            x: [0, 30, -30, 0],
            y: [0, 40, -15, 0],
            scale: [1, 0.9, 1.1, 1],
          }}
          transition={{
            duration: 22,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="absolute top-[25%] right-[-12%] w-[40vw] h-[40vw] rounded-full bg-[radial-gradient(circle,rgba(219,39,119,0.06)_0%,rgba(0,0,0,0)_70%)] blur-[95px]"
        />
        
        {/* Fine, subtle ambient light sweep across the center */}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#06040f]/20 to-[#06040f]/95" />
      </div>

      {/* ⚽ FOOTBALL SEASON PROMOTIONAL HEADER STRIPE */}
      {promoBannerOpen && (
        <div className="bg-[#124d15] text-[#bafcb3] text-[11px] font-semibold py-1 px-4 flex items-center justify-between border-b border-[#1b611e]/40 z-50 select-none relative shrink-0">
          <div className="flex items-center gap-2 mx-auto md:mx-0 truncate">
            <span className="text-sm">🎉</span>
            <span className="text-[11px] text-white">Pacote Limitado da Temporada de Futebol, Até <span className="text-[#ffe054] font-bold">89% de Desconto!</span></span>
          </div>
          <div className="hidden md:flex items-center gap-3 shrink-0">
            <button 
              onClick={() => { setPopiEnergy(120); triggerToast("Desconto SVIP ativado! ✨ Seu saldo e privilégios são infinitos."); }}
              className="bg-[#ffe454] hover:bg-[#ffd000] text-[#3c1d00] px-3 py-0.5 rounded-full font-bold text-[10px] transition-all cursor-pointer"
            >
              Garantir Desconto
            </button>
            <button onClick={() => setPromoBannerOpen(false)} className="text-white hover:text-red-400 p-0.5 cursor-pointer" title="Fechar anúncio">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* 🔮 PREMIUM HORIZONTAL NAVBAR REPRODUCED FROM THE IMAGES */}
      <header className="h-[65px] px-4 lg:px-8 bg-[#0b0b0e]/95 border-b border-[#20212a] flex items-center justify-between z-40 relative select-none shrink-0">
        {/* Left segment: Brand Logo & Main Navigation Menus */}
        <div className="flex items-center gap-7">
          {/* Logo element with swirl glow background matching original */}
          <div 
            className="flex items-center gap-2 cursor-pointer group shrink-0" 
            onClick={() => { setActiveTab(AppTab.DISCOVER); triggerToast("Página inicial do POPIPLUG AI"); }}
          >
            <div className="w-6.5 h-6.5 rounded-full bg-gradient-to-tr from-purple-600 via-indigo-600 to-pink-500 p-1 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <svg className="w-4 h-4 text-white animate-spin-slow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m12.728 12.728l.707-.707" />
              </svg>
            </div>
            <span className="font-sans font-black text-xs md:text-sm tracking-widest text-[#a78bfa] group-hover:text-white transition-colors">POPIPLUG AI</span>
          </div>

          {/* MENUS WITH CHEVRON/DROPDOWNS ON HOVER */}
          <div className="hidden lg:flex items-center gap-5 text-[12.5px] font-bold text-slate-300">
            {/* OPTION 1: EXPLORAR */}
            <div 
              className="relative py-4"
              onMouseEnter={() => setHoveredMenu("explorar")}
              onMouseLeave={() => setHoveredMenu(null)}
            >
              <button 
                className={`flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer bg-transparent border-none outline-none ${
                  hoveredMenu === "explorar" || activeTab === AppTab.DISCOVER ? "text-[#a78bfa] font-black" : ""
                }`}
                onClick={() => { setActiveTab(AppTab.DISCOVER); triggerToast("Navegando pela galeria de modelos populares!"); }}
              >
                <span>Explorar</span>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-200 ${hoveredMenu === "explorar" ? "rotate-180" : ""}`} />
              </button>

              {/* OPTION 1 SUBMENU DROPDOWN */}
              {hoveredMenu === "explorar" && (
                <div 
                  className="absolute left-[-50px] top-[48px] bg-[#141418] border border-[#262730] rounded-2xl shadow-2xl p-5 grid grid-cols-1 md:grid-cols-3 gap-5 w-[280px] md:w-[750px] z-50 text-left transition-all duration-200 animate-in fade-in slide-in-from-top-1"
                >
                  {/* Column 1 */}
                  <div className="space-y-3">
                    <div 
                      onClick={() => { setActiveTab(AppTab.DISCOVER); setHoveredMenu(null); triggerToast("Feed da comunidade carregado!"); }}
                      className="flex gap-2.5 group/item cursor-pointer hover:bg-white/5 p-2 rounded-xl transition"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#1e202e] border border-[#2f3248] flex items-center justify-center text-indigo-450 shrink-0 group-hover/item:bg-indigo-600 group-hover/item:text-white transition-colors">
                        <Compass className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-100 group-hover/item:text-indigo-400">Página Inicial</p>
                        <p className="text-[9.5px] text-slate-400 mt-0.5 leading-tight">Feed da comunidade e conteúdo em destaque</p>
                      </div>
                    </div>

                    <div 
                      onClick={() => { setActiveTab(AppTab.DISCOVER); setHoveredMenu(null); triggerToast("Visualizando aplicativos de IA"); }}
                      className="flex gap-2.5 group/item cursor-pointer hover:bg-white/5 p-2 rounded-xl transition"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#1e202e] border border-[#2f3248] flex items-center justify-center text-indigo-450 shrink-0 group-hover/item:bg-indigo-600 group-hover/item:text-white transition-colors">
                        <LayoutGrid className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-100 group-hover/item:text-indigo-400">Aplicativos de IA</p>
                        <p className="text-[9.5px] text-slate-400 mt-0.5 leading-tight">Aplicativos de IA gratuitos e de alta qualidade</p>
                      </div>
                    </div>

                    <div 
                      onClick={() => { setActiveTab(AppTab.BUDDY); setHoveredMenu(null); triggerToast("Inicializando consultor PopiBuddy!"); }}
                      className="flex gap-2.5 group/item cursor-pointer hover:bg-white/5 p-2 rounded-xl transition"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#1e202e] border border-[#2f3248] flex items-center justify-center text-indigo-450 shrink-0 group-hover/item:bg-indigo-600 group-hover/item:text-white transition-colors">
                        <Bot className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-100 group-hover/item:text-indigo-400">Agentes de IA</p>
                        <p className="text-[9.5px] text-slate-400 mt-0.5 leading-tight">Desperte a criatividade com a conversa</p>
                      </div>
                    </div>

                    <div 
                      onClick={() => { setActiveTab(AppTab.BUDDY); setHoveredMenu(null); triggerToast("Trocando para catálogo de Personagens!"); }}
                      className="flex gap-2.5 group/item cursor-pointer hover:bg-white/5 p-2 rounded-xl transition"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#1e202e] border border-[#2f3248] flex items-center justify-center text-indigo-450 shrink-0 group-hover/item:bg-indigo-600 group-hover/item:text-white transition-colors">
                        <User className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-100 group-hover/item:text-indigo-400">Personagens de IA</p>
                        <p className="text-[9.5px] text-slate-400 mt-0.5 leading-tight font-sans">Interação imersiva de personagens com IA</p>
                      </div>
                    </div>
                  </div>

                  {/* Column 2 */}
                  <div className="space-y-3">
                    <div 
                      onClick={() => { setActiveTab(AppTab.DISCOVER); setHoveredMenu(null); triggerToast("Exibindo modelos treinados"); }}
                      className="flex gap-2.5 group/item cursor-pointer hover:bg-white/5 p-2 rounded-xl transition"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#1e202e] border border-[#2f3248] flex items-center justify-center text-indigo-450 shrink-0 group-hover/item:bg-indigo-600 group-hover/item:text-white transition-colors">
                        <Layers className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-100 group-hover/item:text-indigo-400">Modelos</p>
                        <p className="text-[9.5px] text-slate-400 mt-0.5 leading-tight">Explore mais de um milhão de modelos de IA</p>
                      </div>
                    </div>

                    <div 
                      onClick={() => { setActiveTab(AppTab.GENERATE); setTodayCreateTab("video"); setHoveredMenu(null); triggerToast("Motor de Vídeo de IA ativo!"); }}
                      className="flex gap-2.5 group/item cursor-pointer hover:bg-white/5 p-2 rounded-xl transition"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#1e202e] border border-[#2f3248] flex items-center justify-center text-indigo-450 shrink-0 group-hover/item:bg-indigo-600 group-hover/item:text-white transition-colors">
                        <Video className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-100 group-hover/item:text-indigo-400">Vídeo de IA</p>
                        <p className="text-[9.5px] text-slate-400 mt-0.5 leading-tight">Crie vídeos facilmente com IA de ponta</p>
                      </div>
                    </div>

                    <div 
                      onClick={() => { triggerToast("Área de Treinamento de pesos LoRA corporativos!"); setHoveredMenu(null); }}
                      className="flex gap-2.5 group/item cursor-pointer hover:bg-white/5 p-2 rounded-xl transition"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#1e202e] border border-[#2f3248] flex items-center justify-center text-indigo-450 shrink-0 group-hover/item:bg-indigo-600 group-hover/item:text-white transition-colors">
                        <Cpu className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-100 group-hover/item:text-indigo-400">Treinamento LoRA</p>
                        <p className="text-[9.5px] text-slate-400 mt-0.5 leading-tight">Treinar modelos de IA totalmente personalizados</p>
                      </div>
                    </div>

                    <div 
                      onClick={() => { triggerToast("Painel ComfyUI Workflow no Criador!"); setHoveredMenu(null); }}
                      className="flex gap-2.5 group/item cursor-pointer hover:bg-white/5 p-2 rounded-xl transition"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#1e202e] border border-[#2f3248] flex items-center justify-center text-indigo-450 shrink-0 group-hover/item:bg-indigo-600 group-hover/item:text-white transition-colors">
                        <GitBranch className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-100 group-hover/item:text-indigo-400">ComfyUI Workflow</p>
                        <p className="text-[9.5px] text-slate-400 mt-0.5 leading-tight">Simplifique seu processo de criação de IA</p>
                      </div>
                    </div>
                  </div>

                  {/* Column 3 Tutorials/Blogs */}
                  <div className="space-y-3 md:border-l md:border-[#22232c] md:pl-5">
                    <div 
                      onClick={() => { triggerToast("Acessando feed oficial de blogs!"); setHoveredMenu(null); }}
                      className="flex gap-2.5 group/item cursor-pointer hover:bg-white/5 p-2 rounded-xl transition"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#1e202e] border border-[#2f3248] flex items-center justify-center text-indigo-450 shrink-0 group-hover/item:bg-indigo-600 group-hover/item:text-white transition-colors">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-100 group-hover/item:text-indigo-450">blogs</p>
                        <p className="text-[9.5px] text-slate-400 mt-0.5 leading-tight">Mantenha-se informado com novidades e tendências</p>
                      </div>
                    </div>

                    <div 
                      onClick={() => { triggerToast("Abrindo central oficial de tutoriais e guias de prompt!"); setHoveredMenu(null); }}
                      className="flex gap-2.5 group/item cursor-pointer hover:bg-white/5 p-2 rounded-xl transition"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#1e202e] border border-[#2f3248] flex items-center justify-center text-indigo-450 shrink-0 group-hover/item:bg-indigo-600 group-hover/item:text-white transition-colors">
                        <GraduationCap className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-100 group-hover/item:text-indigo-450">Tutoriais</p>
                        <p className="text-[9.5px] text-slate-400 mt-0.5 leading-tight font-sans">Aprenda a criar prompts profissionais passo a passo</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* OPTION 2: FERRAMENTAS DE IA */}
            <div 
              className="relative py-4"
              onMouseEnter={() => setHoveredMenu("ferramentas")}
              onMouseLeave={() => setHoveredMenu(null)}
            >
              <button 
                className={`flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer bg-transparent border-none outline-none ${
                  hoveredMenu === "ferramentas" || activeTab === AppTab.TOOLS ? "text-[#a78bfa] font-black" : ""
                }`}
                onClick={() => { setActiveTab(AppTab.TOOLS); triggerToast("Buscando Oficina de Ferramentas de IA!"); }}
              >
                <span>Ferramentas de IA</span>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-200 ${hoveredMenu === "ferramentas" ? "rotate-180" : ""}`} />
              </button>

              {/* MEGA MENU OPTION 2 SUBMENU */}
              {hoveredMenu === "ferramentas" && (
                <div 
                  className="absolute left-[-150px] md:left-[-180px] lg:left-0 top-[48px] bg-[#141418] border border-[#262730] rounded-2xl shadow-2xl p-6 grid grid-cols-2 md:grid-cols-4 gap-6 w-[340px] md:w-[940px] z-50 text-left transition-all duration-200 animate-in fade-in slide-in-from-top-1"
                >
                  {/* Column 1: Vídeo de IA */}
                  <div className="space-y-3">
                    <h4 className="text-white text-xs font-bold border-b border-[#25262f] pb-2 font-display uppercase tracking-wider flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-indigo-500"></span> Vídeo de IA
                    </h4>
                    <div className="space-y-1.5 text-slate-350 text-[11px]">
                      <div onClick={() => { setActiveTab(AppTab.GENERATE); setTodayCreateTab("video"); setHoveredMenu(null); triggerToast("Criador de vídeo inteligente ativado!"); }} className="hover:text-purple-400 p-1.5 rounded hover:bg-white/5 cursor-pointer flex items-center justify-between transition-colors">
                        <span>Texto para vídeo</span>
                      </div>
                      <div onClick={() => { setActiveTab(AppTab.GENERATE); setTodayCreateTab("video"); setHoveredMenu(null); triggerToast("Criar Imagem para Vídeo"); }} className="hover:text-purple-400 p-1.5 rounded hover:bg-white/5 cursor-pointer flex items-center justify-between transition-colors">
                        <span>Imagem para vídeo</span>
                        <span className="text-[8px] bg-pink-600 text-white font-bold px-1.5 py-0.5 rounded-md uppercase tracking-wider scale-90 select-none">HOT</span>
                      </div>
                      <div onClick={() => { triggerToast("Controle inteligente de IA Mimite o movimento ativo!"); setHoveredMenu(null); }} className="hover:text-purple-400 p-1.5 rounded hover:bg-white/5 cursor-pointer flex items-center justify-between transition-colors">
                        <span>Mimite o movimento</span>
                        <span className="text-[8px] bg-[#22c55e] text-black font-extrabold px-1.5 py-0.5 rounded-md uppercase tracking-wider scale-90 select-none">NEW</span>
                      </div>
                      <div onClick={() => { triggerToast("Efeito Ativo: IA que agita o quadro"); setHoveredMenu(null); }} className="hover:text-purple-400 p-1.5 rounded hover:bg-white/5 cursor-pointer flex items-center justify-between transition-colors">
                        <span>IA que agita o quadro</span>
                      </div>
                      <div onClick={() => { triggerToast("Ativando cobertura quântica de transmissão de futebol!"); setHoveredMenu(null); }} className="hover:text-purple-400 p-1.5 rounded hover:bg-white/5 cursor-pointer flex items-center justify-between transition-colors">
                        <span>Transmissão de futebol</span>
                      </div>
                      <div onClick={() => { triggerToast("Criação de efeitos de colagem!"); setHoveredMenu(null); }} className="hover:text-purple-400 p-1.5 rounded hover:bg-white/5 cursor-pointer flex items-center justify-between transition-colors">
                        <span>Efeito de colagem</span>
                        <span className="text-[8px] bg-[#22c55e] text-black font-extrabold px-1.5 py-0.5 rounded-md uppercase tracking-wider scale-90 select-none">NEW</span>
                      </div>
                      <div onClick={() => { triggerToast("Carregando layout de duelo transfroneiriço..."); setHoveredMenu(null); }} className="hover:text-purple-400 p-1.5 rounded hover:bg-white/5 cursor-pointer flex items-center justify-between transition-colors">
                        <span>Duelo transfroneiriço</span>
                      </div>
                      <div onClick={() => { setActiveTab(AppTab.TOOLS); setHoveredMenu(null); }} className="text-[#a78bfa] font-bold text-[10.5px] p-1.5 cursor-pointer block hover:underline transition">
                        Explore mais &gt;&gt;
                      </div>
                    </div>
                  </div>

                  {/* Column 2: Imagen de IA */}
                  <div className="space-y-3">
                    <h4 className="text-white text-xs font-bold border-b border-[#25262f] pb-2 font-display uppercase tracking-wider flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-indigo-500"></span> Imagen de IA
                    </h4>
                    <div className="space-y-1.5 text-slate-350 text-[11px]">
                      <div onClick={() => { setActiveTab(AppTab.GENERATE); setHoveredMenu(null); }} className="hover:text-purple-400 p-1.5 rounded hover:bg-white/5 cursor-pointer flex items-center justify-between transition-colors">
                        <span>Texto para imagem</span>
                      </div>
                      <div onClick={() => { setActiveTab(AppTab.GENERATE); setHoveredMenu(null); }} className="hover:text-purple-400 p-1.5 rounded hover:bg-white/5 cursor-pointer flex items-center justify-between transition-colors">
                        <span>Imagem para imagem</span>
                      </div>
                      <div onClick={() => { triggerToast("Carregando Gerador de Bebê com IA!"); setHoveredMenu(null); }} className="hover:text-purple-400 p-1.5 rounded hover:bg-white/5 cursor-pointer flex items-center justify-between transition-colors">
                        <span>Gerador de bebê IA</span>
                      </div>
                      <div onClick={() => { triggerToast("Visualizando Efeitos Fotográficos de Estúdio..."); setHoveredMenu(null); }} className="hover:text-purple-400 p-1.5 rounded hover:bg-white/5 cursor-pointer flex items-center justify-between transition-colors">
                        <span>Efeitos fotográficos</span>
                      </div>
                      <div onClick={() => { triggerToast("Crie Selfie com Celebridades!"); setHoveredMenu(null); }} className="hover:text-purple-400 p-1.5 rounded hover:bg-white/5 cursor-pointer flex items-center justify-between transition-colors">
                        <span>Selfie com celebridade</span>
                      </div>
                      <div onClick={() => { triggerToast("Abrindo Gerador de Roupas Virtuais!"); setHoveredMenu(null); }} className="hover:text-purple-400 p-1.5 rounded hover:bg-white/5 cursor-pointer flex items-center justify-between transition-colors">
                        <span>Gerador de roupas</span>
                      </div>
                      <div onClick={() => { triggerToast("Inicializando Gerador de IA de Estúdio."); setHoveredMenu(null); }} className="hover:text-purple-400 p-1.5 rounded hover:bg-white/5 cursor-pointer flex items-center justify-between transition-colors">
                        <span>Gerador de IA estúdio</span>
                      </div>
                      <div onClick={() => { setActiveTab(AppTab.DISCOVER); setHoveredMenu(null); }} className="text-[#a78bfa] font-bold text-[10.5px] p-1.5 cursor-pointer block hover:underline transition">
                        Explore mais &gt;&gt;
                      </div>
                    </div>
                  </div>

                  {/* Column 3: Efeitos de Vídeo */}
                  <div className="space-y-3">
                    <h4 className="text-white text-xs font-bold border-b border-[#25262f] pb-2 font-display uppercase tracking-wider flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-indigo-500"></span> Efeitos de Vídeo
                    </h4>
                    <div className="space-y-1.5 text-slate-350 text-[11px]">
                      <div onClick={() => { triggerToast("Comando Mandando Ver ativado!"); setHoveredMenu(null); }} className="hover:text-purple-400 p-1.5 rounded hover:bg-white/5 cursor-pointer flex items-center justify-between transition-colors">
                        <span>Mandando ver</span>
                      </div>
                      <div onClick={() => { triggerToast("Disparando envio de flores virtuais em vídeo!"); setHoveredMenu(null); }} className="hover:text-purple-400 p-1.5 rounded hover:bg-white/5 cursor-pointer flex items-center justify-between transition-colors">
                        <span>Envie flores</span>
                      </div>
                      <div onClick={() => { triggerToast("Efeito Dolly Zoom para renderizações!"); setHoveredMenu(null); }} className="hover:text-purple-400 p-1.5 rounded hover:bg-white/5 cursor-pointer flex items-center justify-between transition-colors">
                        <span>Zoom dolly</span>
                      </div>
                      <div onClick={() => { triggerToast("Efeito Fique Rico carregado!"); setHoveredMenu(null); }} className="hover:text-purple-400 p-1.5 rounded hover:bg-white/5 cursor-pointer flex items-center justify-between transition-colors">
                        <span>Fique Rico</span>
                      </div>
                      <div onClick={() => { triggerToast("Processador de Vídeo de Abraço IA ativo."); setHoveredMenu(null); }} className="hover:text-purple-400 p-1.5 rounded hover:bg-white/5 cursor-pointer flex items-center justify-between transition-colors">
                        <span>Efeito Abraço IA</span>
                      </div>
                      <div onClick={() => { triggerToast("Configurando efeitos de carros em alta definição!"); setHoveredMenu(null); }} className="hover:text-[#a78bfa] p-1.5 rounded hover:bg-white/5 cursor-pointer flex items-center justify-between transition-colors">
                        <span>Efeito Carro IA</span>
                      </div>
                      <div onClick={() => { triggerToast("Tratamento de vídeo de animação de aniversário!"); setHoveredMenu(null); }} className="hover:text-[#a78bfa] p-1.5 rounded hover:bg-white/5 cursor-pointer flex items-center justify-between transition-colors">
                        <span>Efeito Aniversário IA</span>
                      </div>
                      <div onClick={() => { setActiveTab(AppTab.TOOLS); setHoveredMenu(null); }} className="text-[#a78bfa] font-bold text-[10.5px] p-1.5 cursor-pointer block hover:underline transition">
                        Explore mais &gt;&gt;
                      </div>
                    </div>
                  </div>

                  {/* Column 4: Oficial */}
                  <div className="space-y-3">
                    <h4 className="text-white text-xs font-bold border-b border-[#25262f] pb-2 font-display uppercase tracking-wider flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-indigo-500"></span> Oficial
                    </h4>
                    <div className="space-y-1.5 text-slate-355 text-[11px]">
                      <div onClick={() => { triggerToast("Selecionei controle de movimento inteligente!"); setHoveredMenu(null); }} className="hover:text-purple-400 p-1.5 rounded hover:bg-white/5 cursor-pointer flex items-center justify-between transition-colors">
                        <span>Controle de movimento</span>
                        <span className="text-[8px] bg-pink-600 text-white font-bold px-1.5 py-0.5 rounded-md uppercase tracking-wider scale-90 select-none">HOT</span>
                      </div>
                      <div onClick={() => { triggerToast("Filtro fotográfico de IA!"); setHoveredMenu(null); }} className="hover:text-purple-400 p-1.5 rounded hover:bg-white/5 cursor-pointer flex items-center justify-between transition-colors">
                        <span>Filtro de IA</span>
                      </div>
                      <div onClick={() => { setActiveTab(AppTab.TOOLS); setSelectedTool("upscale"); setHoveredMenu(null); triggerToast("Acessando super-resolução HD!"); }} className="hover:text-purple-400 p-1.5 rounded hover:bg-white/5 cursor-pointer flex items-center justify-between transition-colors">
                        <span>Ampliador de imagem</span>
                      </div>
                      <div onClick={() => { setActiveTab(AppTab.TOOLS); setSelectedTool("bg-remove"); setHoveredMenu(null); triggerToast("Abri removedor de fundo!"); }} className="hover:text-purple-400 p-1.5 rounded hover:bg-white/5 cursor-pointer flex items-center justify-between transition-colors">
                        <span>Removedor de fundo</span>
                      </div>
                      <div onClick={() => { triggerToast("Ajustes de maquiagem automática de IA!"); setHoveredMenu(null); }} className="hover:text-[#a78bfa] p-1.5 rounded hover:bg-white/5 cursor-pointer flex items-center justify-between transition-colors">
                        <span>Maquiagem de IA</span>
                      </div>
                      <div onClick={() => { triggerToast("Borracha mágica de pixels ativa."); setHoveredMenu(null); }} className="hover:text-[#a78bfa] p-1.5 rounded hover:bg-white/5 cursor-pointer flex items-center justify-between transition-colors">
                        <span>Borracha IA</span>
                      </div>
                      <div onClick={() => { triggerToast("Lançador Seedance 2.0 ativado!"); setHoveredMenu(null); }} className="hover:text-[#a78bfa] p-1.5 rounded hover:bg-white/5 cursor-pointer flex items-center justify-between transition-colors">
                        <span>Seedance 2.0</span>
                        <span className="text-[8px] bg-[#22c55e] text-black font-extrabold px-1.5 py-0.5 rounded-md uppercase tracking-wider scale-90 select-none">NEW</span>
                      </div>
                      <div onClick={() => { setActiveTab(AppTab.TOOLS); setHoveredMenu(null); }} className="text-[#a78bfa] font-bold text-[10.5px] p-1.5 cursor-pointer block hover:underline transition">
                        Explore mais &gt;&gt;
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* OPTION 3: COMUNIDADE */}
            <div 
              className="relative py-4"
              onMouseEnter={() => setHoveredMenu("comunidade")}
              onMouseLeave={() => setHoveredMenu(null)}
            >
              <button 
                className={`flex items-center gap-1 hover:text-white transition-colors cursor-pointer bg-transparent border-none outline-none ${
                  hoveredMenu === "comunidade" ? "text-[#a78bfa] font-black" : ""
                }`}
              >
                <span>Comunidade</span>
                <span className="text-[9px] text-slate-500 ml-0.5">∨</span>
              </button>

              {/* LIST DROPDOWN FOR COMUNIDADE */}
              {hoveredMenu === "comunidade" && (
                <div 
                  className="absolute left-0 top-[48px] bg-[#141418] border border-[#262730] rounded-xl shadow-2xl py-2 px-1 w-[200px] z-50 text-left transition-all duration-200 animate-in fade-in slide-in-from-top-1"
                >
                  {[
                    "Centro Comunitário",
                    "Eventos",
                    "Círculos",
                    "inspiração",
                    "Classificação"
                  ].map((item) => (
                    <div 
                      key={item}
                      onClick={() => { triggerToast(`Abrindo canal: ${item}`); setHoveredMenu(null); }}
                      className="text-slate-300 text-xs px-3 py-2.5 rounded-lg hover:bg-white/5 hover:text-[#a78bfa] cursor-pointer transition-colors"
                    >
                      {item}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* OPTION 4: TREINAMENTO */}
            <div 
              className="relative py-4"
              onMouseEnter={() => setHoveredMenu("treinamento")}
              onMouseLeave={() => setHoveredMenu(null)}
            >
              <button 
                className={`flex items-center gap-1 hover:text-white transition-colors cursor-pointer bg-transparent border-none outline-none ${
                  hoveredMenu === "treinamento" ? "text-[#a78bfa] font-black" : ""
                }`}
              >
                <span>Treinamento</span>
                <span className="text-[9px] text-slate-500 ml-0.5">∨</span>
              </button>

              {/* LIST DROPDOWN FOR TREINAMENTO */}
              {hoveredMenu === "treinamento" && (
                <div 
                  className="absolute left-0 top-[48px] bg-[#141418] border border-[#262730] rounded-xl shadow-2xl py-2.5 px-1 w-[210px] z-50 text-left transition-all duration-200 animate-in fade-in slide-in-from-top-1"
                >
                  <p className="text-[9.5px] text-slate-500 font-bold tracking-wider uppercase px-3 pb-2 border-b border-white/5 mb-1.5 selection:bg-slate-800">
                    Treinamento de modelos
                  </p>
                  {[
                    "Treinamento rápido",
                    "Imagem Treinamento",
                    "Treinamento em lote"
                  ].map((item) => (
                    <div 
                      key={item}
                      onClick={() => { triggerToast(`Iniciando estúdio para ${item}...`); setHoveredMenu(null); }}
                      className="text-slate-300 text-xs px-3 py-2 rounded-lg hover:bg-white/5 hover:text-[#a78bfa] cursor-pointer transition-colors"
                    >
                      {item}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right side segment: Search block, Purple Criar action, VIP, Language A/文, Login button */}
        <div className="flex items-center gap-3.5 flex-1 justify-end max-w-2xl">
          {/* SEARCH COMPONENT (Tudo dropdown + Input text) */}
          <div className="relative flex items-center bg-[#13141a] rounded-full border border-[#232533] pl-3.5 pr-2.5 py-1.5 max-w-[320px] w-full gap-2">
            {/* Search selector droptrigger */}
            <div 
              onClick={() => setSearchFilterOpen(!searchFilterOpen)}
              className="text-[11px] font-semibold text-slate-400 border-r border-[#232533] pr-2.5 flex items-center gap-1 cursor-pointer hover:text-white transition-colors select-none shrink-0"
            >
              <span>{currentSearchCategory}</span>
              <span className="text-[8px] text-slate-500">∨</span>
            </div>

            {/* TEXT INPUT FIELD FOR GLOBAL QUERY SEARCH */}
            <div className="relative flex-1 flex items-center">
              <Search className="w-3.5 h-3.5 text-slate-500 mr-2 shrink-0" />
              <input
                type="text"
                placeholder="Buscar"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-transparent text-white text-xs outline-none font-sans placeholder-slate-600 border-none p-0 focus:ring-0 focus:outline-none"
              />
            </div>

            {/* SELECTION POPUP LIST UNDER TUDO FILTER */}
            {searchFilterOpen && (
              <div 
                className="absolute left-0 top-[45px] bg-[#141418] border border-[#262730] rounded-xl shadow-2xl py-1.5 px-1 w-[170px] z-50 text-left animate-in fade-in slide-in-from-top-1"
                onMouseLeave={() => setSearchFilterOpen(false)}
              >
                {[
                  "Tudo",
                  "Vídeo de IA",
                  "Imagem",
                  "Modelo",
                  "Personagens IA",
                  "Apps de IA",
                  "Postagem",
                  "Fluxo de trabalho",
                  "Usuário"
                ].map((cat) => (
                  <div 
                    key={cat}
                    onClick={() => { setCurrentSearchCategory(cat); setSearchFilterOpen(false); triggerToast(`Filtro de pesquisa: ${cat}`); }}
                    className={`text-xs px-3 py-1.5 rounded-lg hover:bg-white/5 cursor-pointer flex items-center justify-between transition-colors ${
                      currentSearchCategory === cat ? "text-[#a78bfa] font-bold bg-white/5" : "text-slate-350"
                    }`}
                  >
                    <span>{cat}</span>
                    {currentSearchCategory === cat && <Check className="w-3.5 h-3.5 text-[#a78bfa]" />}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sparkle Paint Criar primary gradient button with chevron list */}
          <div className="relative">
            <button
              onClick={() => setCriarMenuOpen(!criarMenuOpen)}
              onMouseEnter={() => setCriarMenuOpen(true)}
              className="bg-gradient-to-r from-purple-500 via-purple-600 to-indigo-600 text-white text-xs font-bold px-4 py-2.5 rounded-full flex items-center gap-1.5 hover:brightness-110 active:scale-95 transition-all cursor-pointer shadow-lg shadow-purple-500/10 border-none outline-none"
            >
              <span className="text-xs">🎨</span>
              <span>Criar</span>
              <span className="text-[9px] opacity-80 border-l border-white/20 pl-1.5 ml-1">∨</span>
            </button>

            {/* CRIAR BTN MULTI-OPTIONS popup menu */}
            {criarMenuOpen && (
              <div 
                className="absolute right-0 top-[45px] bg-[#141418] border border-[#25262f] rounded-xl shadow-2xl p-2.5 w-[250px] z-50 text-left animate-in fade-in slide-in-from-top-1"
                onMouseLeave={() => setCriarMenuOpen(false)}
              >
                <div className="space-y-0.5">
                  <div 
                    onClick={() => { setActiveTab(AppTab.GENERATE); setTodayCreateTab("image"); setCriarMenuOpen(false); triggerToast("Criar Imagem de IA ativo!"); }}
                    className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-white/5 cursor-pointer text-slate-200"
                  >
                    <Sparkle className="w-4 h-4 text-[#a78bfa]" />
                    <span className="text-xs font-semibold">Criar imagem</span>
                  </div>

                  <div 
                    onClick={() => { setActiveTab(AppTab.GENERATE); setTodayCreateTab("video"); setCriarMenuOpen(false); triggerToast("Motor de criação de vídeos quentes ativo!"); }}
                    className="flex items-center justify-between p-2 rounded-lg hover:bg-white/5 cursor-pointer text-slate-200"
                  >
                    <div className="flex items-center gap-2.5">
                      <Video className="w-4 h-4 text-pink-500" />
                      <span className="text-xs font-semibold">Fazer Vídeos</span>
                    </div>
                    <span className="text-[7px] bg-pink-600 text-white font-extrabold px-1.5 py-0.5 rounded uppercase tracking-wider scale-95 leading-none">HOT</span>
                  </div>

                  <div 
                    onClick={() => { setActiveTab(AppTab.BUDDY); setCriarMenuOpen(false); }}
                    className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-white/5 cursor-pointer text-slate-200"
                  >
                    <Bot className="w-4 h-4 text-blue-400" />
                    <span className="text-xs font-semibold">Modo Agente IA</span>
                  </div>

                  <div 
                    onClick={() => { triggerToast("Área de criação de áudio e música..."); setCriarMenuOpen(false); }}
                    className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-white/5 cursor-pointer text-slate-200"
                  >
                    <Music className="w-4 h-4 text-indigo-400" />
                    <span className="text-xs font-semibold">Criar música</span>
                  </div>

                  <div 
                    onClick={() => { triggerToast("Compartilhe sua obra de arte!"); setCriarMenuOpen(false); }}
                    className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-white/5 cursor-pointer text-slate-200"
                  >
                    <FileText className="w-4 h-4 text-slate-400" />
                    <span className="text-xs font-semibold">Publicação</span>
                  </div>
                </div>

                <div className="my-2 border-t border-white/5"></div>
                <p className="text-[9.5px] text-slate-500 font-bold tracking-wider uppercase px-2 pb-1 bg-transparent select-none">
                  Ferramentas profissionais
                </p>

                <div className="space-y-0.5">
                  <div onClick={() => { setActiveTab(AppTab.GENERATE); setCriarMenuOpen(false); triggerToast("Lançando criação de histórias ilustradas..."); }} className="flex items-center justify-between p-2 rounded-lg hover:bg-white/5 cursor-pointer text-slate-400 hover:text-white-200">
                    <span className="text-xs font-sans">Criação de história</span>
                  </div>

                  <div onClick={() => { setActiveTab(AppTab.TOOLS); setCriarMenuOpen(false); triggerToast("Crie uma nova aplicação no painel!"); }} className="flex items-center justify-between p-2 rounded-lg hover:bg-white/5 cursor-pointer text-slate-400 hover:text-white-200">
                    <span className="text-xs">Nova aplicação de IA</span>
                    <ChevronRight className="w-3 h-3 text-slate-500" />
                  </div>

                  <div onClick={() => { triggerToast("Explore os modelos"); setCriarMenuOpen(false); }} className="flex items-center justify-between p-2 rounded-lg hover:bg-white/5 cursor-pointer text-slate-400 hover:text-white-200">
                    <span className="text-xs">Modelo</span>
                    <ChevronRight className="w-3 h-3 text-slate-500" />
                  </div>

                  <div onClick={() => { setActiveTab(AppTab.BUDDY); setCriarMenuOpen(false); triggerToast("Criar nova personagem de IA..."); }} className="flex items-center justify-between p-2 rounded-lg hover:bg-white/5 cursor-pointer text-slate-400 hover:text-white-200">
                    <span className="text-xs">Criar nova personagem de IA</span>
                    <ChevronRight className="w-3 h-3 text-slate-500" />
                  </div>

                  <div onClick={() => { triggerToast("Acessando Workflow estúdio de ComfyUI!"); setCriarMenuOpen(false); }} className="flex items-center justify-between p-2 rounded-lg hover:bg-white/5 cursor-pointer text-slate-400 hover:text-white-200">
                    <span className="text-xs text-slate-300 font-semibold font-sans">ComfyUI</span>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-[7px] bg-[#ffd700] text-black font-extrabold px-1 rounded scale-90 leading-none">FREE</span>
                      <ChevronRight className="w-3 h-3 text-slate-500" />
                    </div>
                  </div>

                  <div onClick={() => { triggerToast("Frequência de áudio quântica do motor."); setCriarMenuOpen(false); }} className="flex items-center justify-between p-2 rounded-lg hover:bg-white/5 cursor-pointer text-slate-400 hover:text-white-200">
                    <span className="text-xs">Áudio de IA</span>
                    <ChevronRight className="w-3 h-3 text-slate-500" />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* VIP store basket golden icon with privilege popup */}
          <div className="relative">
            <button 
              onMouseEnter={() => setVipMenuOpen(true)}
              onClick={() => setVipMenuOpen(!vipMenuOpen)}
              className="text-[#facc15] hover:text-[#fef08a] hover:scale-105 transition-all p-2 bg-[#1b1c25]/40 rounded-full border border-[#2b2e42]/50 cursor-pointer outline-none shrink-0"
              title="SVIP Store"
            >
              <svg className="w-[17px] h-[17px] drop-shadow-[0_0_4px_rgba(250,204,21,0.2)]" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2a1 1 0 0 1 .993.883L13 3v2.05a7 7 0 0 1 5.922 6.559L19 11.83V16h1a1 1 0 0 1 .117 1.993L20 18H4a1 1 0 0 1-.117-1.993L4 16h1v-4.17a7 7 0 0 1 5.925-6.556L11 5.05V3a1 1 0 0 1 1-1zm0 18a3 3 0 0 1-2.824-1.995L9.17 18h5.659a3 3 0 0 1-2.829 2zM12 8a3.5 3.5 0 0 0-3.495 3.308L8.5 11.5V16h7v-4.5a3.5 3.5 0 0 0-3.5-3.5zm0 2a1.5 1.5 0 0 1 1.493 1.355L13.5 11.5v3h-3v-3c0-.776.58-1.416 1.336-1.493L12 10z" />
              </svg>
            </button>

            {/* VIP PRIVILEGES DETAIL POPUP */}
            {vipMenuOpen && (
              <div 
                className="absolute right-[-60px] sm:right-0 top-[45px] bg-[#141418] border border-[#262732] rounded-2xl shadow-2xl p-5 w-[310px] z-50 text-left animate-in fade-in slide-in-from-top-1"
                onMouseLeave={() => setVipMenuOpen(false)}
              >
                <div className="flex items-center gap-3.5 mb-3.5 pb-3 border-b border-white/5">
                  <div className="w-9 h-9 rounded-full bg-yellow-500/15 border border-yellow-500/30 flex items-center justify-center text-yellow-400 shrink-0">
                    <Crown className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-black text-yellow-400 uppercase tracking-widest leading-none">SeaArt SVIP</p>
                      <span className="text-[8.5px] bg-[#222] text-[#888] px-1.5 py-0.5 rounded-full leading-none select-none font-mono font-bold">Não ativado</span>
                    </div>
                    <p className="text-[9.5px] text-slate-400 mt-1 leading-none">Apenas R$0.52 para testar!</p>
                  </div>
                </div>

                <div className="flex justify-between items-center text-[10.5px] mb-3">
                  <span className="font-bold text-slate-200">Privilégios do SeaArt SVIP</span>
                  <span className="text-[9.5px] text-yellow-400 cursor-pointer hover:underline">Todos os benefícios &gt;</span>
                </div>

                <div className="grid grid-cols-2 gap-2 mb-4 text-left">
                  <div className="p-2 rounded-lg bg-white/5 border border-white/5">
                    <p className="text-[9.5px] font-bold text-white flex items-center gap-1">✨ Energia abundante</p>
                    <p className="text-[8px] text-slate-400 mt-0.5">Saldo sempre restaurado</p>
                  </div>
                  <div className="p-2 rounded-lg bg-white/5 border border-white/5">
                    <p className="text-[9.5px] font-bold text-white flex items-center gap-1">⚡ Geração rápida</p>
                    <p className="text-[8px] text-slate-400 mt-0.5">Sem filas, render ultra veloz</p>
                  </div>
                  <div className="p-2 rounded-lg bg-white/5 border border-white/5">
                    <p className="text-[9.5px] font-bold text-white flex items-center gap-1">🆓 Criação gratuita</p>
                    <p className="text-[8px] text-slate-400 mt-0.5">Mais de 500 modelos no plano</p>
                  </div>
                  <div className="p-2 rounded-lg bg-white/5 border border-white/5">
                    <p className="text-[9.5px] font-bold text-white flex items-center gap-1">🌟 Saída premium</p>
                    <p className="text-[8px] text-slate-400 mt-0.5">Qualidade cinematográfica</p>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-orange-500/10 border border-orange-500/20 text-center mb-3">
                  <p className="text-[10px] text-orange-200">Oferecemos uma oportunidade de teste corporativo de 24 horas por <strong>R$0.52</strong>!</p>
                </div>

                <button 
                  type="button"
                  onClick={() => { setPopiEnergy(120); setVipMenuOpen(false); triggerToast("✨ SVIP ativado temporariamente com energia ilimitada no teste!"); }}
                  className="w-full bg-[#faad14] hover:bg-[#ffd666] duration-200 text-[#301600] font-sans font-black py-2 rounded-xl text-xs transition uppercase tracking-widest cursor-pointer outline-none border-none"
                >
                  COMEÇAR
                </button>
                <p className="text-[8px] text-slate-500 text-center mt-1.5">Válido por 24 horas diárias</p>
              </div>
            )}
          </div>

          {/* Language Selection A/文 */}
          <div className="relative">
            <button 
              onMouseEnter={() => setLanguageMenuOpen(true)}
              onClick={() => setLanguageMenuOpen(!languageMenuOpen)}
              className="text-slate-400 hover:text-white hover:bg-[#1b1c25]/45 hover:border-slate-600 transition-colors text-xs font-semibold px-2 py-1.5 rounded-lg border border-slate-800 flex items-center gap-1.5 shrink-0 bg-transparent cursor-pointer"
              title="Idioma"
            >
              <span>A</span>
              <span className="text-[10px] text-slate-600 font-normal">/</span>
              <span>文</span>
            </button>

            {languageMenuOpen && (
              <div 
                className="absolute right-0 top-[45px] bg-[#141418] border border-[#262732] rounded-xl shadow-2xl py-1 px-1 w-[140px] z-50 text-left animate-in fade-in slide-in-from-top-1"
                onMouseLeave={() => setLanguageMenuOpen(false)}
              >
                {[
                  "Português (Brasil)",
                  "English (US)",
                  "Español",
                  "日本語",
                  "한국어"
                ].map((lang) => (
                  <div 
                    key={lang}
                    onClick={() => { setSelectedLanguage(lang); setLanguageMenuOpen(false); triggerToast(`Idioma alterado para: ${lang}`); }}
                    className={`text-xs px-2.5 py-1.5 rounded-lg hover:bg-white/5 cursor-pointer flex items-center justify-between transition-colors ${
                      selectedLanguage === lang ? "text-[#a78bfa] font-bold" : "text-slate-350"
                    }`}
                  >
                    <span>{lang}</span>
                    {selectedLanguage === lang && <Check className="w-3 h-3 text-[#a78bfa]" />}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Login Button */}
          <button 
            onClick={() => triggerToast("Conta POPIPLUG AI conectada com sucesso!")} 
            className="text-slate-300 hover:text-white border border-[#2f3246] hover:bg-slate-800 font-bold text-xs px-4 py-1.5 rounded-full transition-all shrink-0 bg-transparent cursor-pointer"
          >
            Login
          </button>
        </div>
      </header>

      {/* COLUMN CONTENT CONTAINER */}
      <main className="flex-1 flex flex-col min-h-screen relative overflow-hidden z-10 bg-gradient-to-b from-[#05031b] via-[#030113] to-[#02000c]">
        {/* POPI ENERGY STATUS BAR RIGHT UNDER HEADER FOR FEEDBACK */}
        <div className="bg-[#050315] border-b border-[#1b1c2b]/30 py-1.5 px-4 flex items-center justify-between text-[10px] text-slate-400 select-none">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 font-semibold text-[#818cf8]">
              <Zap className="w-3 h-3 text-[#a78bfa] animate-pulse" /> Energia Popi:
            </span>
            <span className="font-mono text-slate-200">{popiEnergy} / 120 ✨</span>
            <div className="w-20 bg-slate-900 h-1.5 rounded-full overflow-hidden border border-slate-800 hidden sm:block">
              <div 
                className="h-full bg-gradient-to-r from-blue-500 to-[#a78bfa]"
                style={{ width: `${(popiEnergy / 120) * 100}%` }}
              ></div>
            </div>
          </div>
          <p className="font-mono text-[9px] text-slate-500">GPU ACTIVE · NEON FUSION ENGINE</p>
        </div>

        {/* SWITCH THE VIEWS */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          <AnimatePresence mode="wait">
            
            {/* TAB 1: DISCOVER SCROLLING MASONRY */}
            {activeTab === AppTab.DISCOVER && (
              <motion.div
                key="tab-discover"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.18 }}
                className="space-y-6"
              >
                {/* PROMOTION ANNOUNCEMENT STRIP */}
                {promoBannerOpen && (
                  <div className="bg-gradient-to-r from-blue-700 via-purple-700 to-indigo-800 text-white text-[11px] font-medium py-2 px-4 rounded-xl flex items-center justify-between shadow-lg shadow-blue-500/10 border border-blue-500/20">
                    <div className="flex items-center gap-2">
                      <span className="animate-bounce">⚽</span>
                      <span><strong>Pacote Limitado da Temporada de Futebol:</strong> Desconto de até 89% em PlugPoints e planos premium hoje!</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => triggerToast("89% de Desconto ativado! PlugPoints extras foram creditados em sua conta fictícia. ✨")}
                        className="bg-white text-blue-950 px-2.5 py-0.5 rounded-full font-bold text-[10px] hover:bg-slate-100 transition-all cursor-pointer"
                      >
                        Garantir Cupom
                      </button>
                      <button onClick={() => setPromoBannerOpen(false)} className="text-white/75 hover:text-white ml-1 cursor-pointer">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {/* HERO SECTION DECORATIONS */}
                <div className="relative text-center pt-8 pb-3 space-y-4 max-w-5xl mx-auto">
                  {/* Subtle purple radial glow */}
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[250px] bg-purple-900/15 rounded-full blur-[120px] pointer-events-none"></div>
                  
                  <h1 className="font-sans font-extrabold text-3xl md:text-[45px] text-white tracking-tight leading-normal" id="home-title">
                    Plataforma e Comunidade de Criação de IA Tudo-em-Um
                  </h1>
                  <p className="text-zinc-300 text-xs md:text-[14px] max-w-3xl mx-auto font-sans leading-relaxed tracking-wide opacity-90" id="home-description">
                    Transforme suas ideias em imagens, vídeos e personagens em minutos. Crie, remixe e compartilhe com a comunidade.
                  </p>
                </div>



                {/* INTERACTIVE PROMPT SANDBOX DECORATED BAR */}
                <div className="max-w-[1240px] mx-auto px-1 md:px-3 pt-4">
                  <div className="bg-[#12131a] border border-[#20222f] rounded-2xl p-4 text-left shadow-2xl relative overflow-hidden group">
                    {/* Glowing highlight flare at the bottom */}
                    <div className="absolute -bottom-8 left-1/4 right-1/4 h-16 bg-purple-500/10 rounded-full blur-2xl pointer-events-none group-hover:bg-purple-500/15 transition-all"></div>
                    
                    {/* Top row with input file '+' trigger and the core text box */}
                    <div className="flex gap-3">
                      {/* Square gray '+' Upload Button */}
                      <div 
                        onClick={() => triggerToast("Envie uma imagem de referência para inspirar sua criação!")}
                        className="w-11 h-11 rounded-xl bg-[#1e202e] border border-[#2f3248] flex items-center justify-center text-slate-300 text-lg font-bold hover:bg-[#2d304a] cursor-pointer transition-colors shrink-0 self-start mt-0.5 select-none"
                        title="Enviar imagem de referência"
                      >
                        <span>+</span>
                      </div>

                      {/* Input prompt query */}
                      <div className="flex-1">
                        <textarea
                          rows={2}
                          value={sandboxPrompt}
                          onChange={(e) => setSandboxPrompt(e.target.value)}
                          placeholder="O que você gostaria de criar?"
                          className="w-full bg-transparent text-white text-sm outline-none resize-none placeholder-slate-600 font-sans pt-2 border-none focus:ring-0 focus:outline-none"
                          style={{ minHeight: "44px" }}
                        />
                      </div>
                    </div>

                    {/* Bottom row actions inside prompt console */}
                    <div className="flex items-center justify-between border-t border-[#1c1d28]/80 pt-3 mt-3">
                      {/* Left side selector: Seedance 2.0 / Models */}
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => triggerToast("Modelo Seedance v2.0 selecionado por padrão!")}
                          className="flex items-center gap-1.5 bg-[#1b1c28] border border-[#2b2d41] hover:border-[#3d405b] text-slate-300 text-xs px-3 py-1.5 rounded-lg transition-colors cursor-pointer font-bold outline-none"
                        >
                          <span className="text-[11px]">📁</span>
                          <span>Seedance 2.0</span>
                          <span className="text-[8px] text-slate-500 ml-1">∨</span>
                        </button>
                      </div>

                      {/* Right side prompt execution */}
                      <button
                        onClick={() => {
                          const currentPrompt = sandboxPrompt || "Criação cinematográfica Seedance 2.0 de garota neon em Tóquio";
                          setSettings(prev => ({ ...prev, prompt: currentPrompt }));
                          setActiveTab(AppTab.GENERATE);
                          triggerToast(`Lançando gerador de imagem & vídeo com o prompt: "${currentPrompt}"!`);
                        }}
                        className="bg-gradient-to-r from-purple-500 to-indigo-600 hover:brightness-110 active:scale-95 text-white font-bold text-xs px-5 py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 shadow-md shadow-indigo-600/25 cursor-pointer border-none outline-none"
                      >
                        <Sparkle className="w-3.5 h-3.5 text-white" />
                        <span>Criar</span>
                      </button>
                    </div>
                  </div>

                  {/* CHIPS ROW (Below Prompt box) */}
                  <div className="flex items-center gap-2 mt-3.5 flex-wrap">
                    {/* Reset/Refresh circle icon */}
                    <button 
                      onClick={() => {
                        setSandboxPrompt("");
                        triggerToast("Prompt limpo! Escolha uma das sugestões.");
                      }}
                      className="p-1.5 bg-[#12131a] hover:bg-[#1a1b2a] border border-[#20222f] text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer outline-none"
                      title="Limpar Prompt"
                    >
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                      </svg>
                    </button>

                    {/* Chips from image */}
                    {[
                      { text: "Plano Orbital 360°", desc: "câmera orbitando em 360 graus" },
                      { text: "Recuo Dinâmico", desc: "zoom out rápido com desfoque de movimento em estúdio" },
                      { text: "Subida Épica de Drone", desc: "perspectiva aérea de drone subindo com fov estendido" }
                    ].map(chip => (
                      <button
                        key={chip.text}
                        onClick={() => {
                          setSandboxPrompt(chip.text);
                          triggerToast(`Adicionado comando: ${chip.text}`);
                        }}
                        className="bg-[#12131a] hover:bg-[#1c1d30] border border-[#20222f] hover:border-[#383b58] text-[#94a3b8] hover:text-white px-3.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer font-sans outline-none"
                      >
                        {chip.text}
                      </button>
                    ))}
                  </div>
                </div>

                {/* GALLERY SECTION OF SEEDANCE */}
                <div className="max-w-[1240px] mx-auto px-1 md:px-3 pt-8 pb-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                    
                    {/* Cover 0: Seedance 2.0 Promo banner */}
                    <div className="bg-gradient-to-b from-[#181335] to-[#0d071d] border border-[#302166] rounded-2xl p-5 flex flex-col justify-between text-left shadow-lg min-h-[240px]">
                      <div>
                        <h3 className="text-xl font-bold text-white tracking-tight leading-tight">Seedance 2.0 Chegou</h3>
                        <p className="text-xs text-slate-300 leading-relaxed mt-2 p-0">
                          Gere vídeos com qualidade cinematográfica com o modelo mais avançado.
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          setSettings(prev => ({ ...prev, prompt: "Uma cena cinematográfica com fluidez estendida Seedance 2.0 garota neon em Tóquio" } as any));
                          setActiveTab(AppTab.GENERATE);
                          triggerToast("Parâmetros Seedance 2.0 inicializados!");
                        }}
                        className="w-full bg-gradient-to-r from-purple-500 to-indigo-600 hover:brightness-110 text-white font-bold text-xs py-2 px-4 rounded-xl cursor-pointer transition-all self-end border-none outline-none"
                      >
                        Experimentar Agora
                      </button>
                    </div>

                    {/* Cover 1: Seedance 2.0 Card */}
                    <div 
                      onClick={() => {
                        setSandboxPrompt("Garota de anime com katana neon desferindo corte dinâmico em Tóquio, estilo Seedance 2.0");
                        triggerToast("Carregando prompt do Seedance 2.0!");
                      }}
                      className="group rounded-2xl border border-[#20222f] bg-[#12131a] relative overflow-hidden aspect-[4/3] md:aspect-auto min-h-[240px] transition-all hover:border-[#3c415e] cursor-pointer flex flex-col justify-end p-3.5"
                    >
                      <img 
                        src="https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&q=80&w=400" 
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-all duration-700" 
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/30"></div>
                      
                      {/* Internal Overlay elements from image */}
                      <div className="relative z-10 text-left space-y-1">
                        <span className="text-[10px] text-slate-300 font-mono tracking-wider">For Team</span>
                        <h4 className="text-sm font-black text-white uppercase leading-tight font-display tracking-wide">Seedance 2.0</h4>
                        <p className="text-[9px] text-slate-400 font-mono italic">the most advanced model</p>
                      </div>
                    </div>

                    {/* Cover 2: Evento Da Copa Do Mundo Card */}
                    <div 
                      onClick={() => {
                        setSandboxPrompt("Capa de jornal esportivo retrô WORLD CUP com lance emocionante de jogo de futebol mundial");
                        triggerToast("Carregando prompt do Evento da Copa do Mundo!");
                      }}
                      className="group rounded-2xl border border-[#20222f] bg-[#12131a] relative overflow-hidden aspect-[4/3] md:aspect-auto min-h-[240px] transition-all hover:border-[#3c415e] cursor-pointer flex flex-col justify-end p-3.5"
                    >
                      <img 
                        src="https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&q=80&w=400" 
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-all duration-700" 
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent"></div>
                      
                      <div className="relative z-10 text-left">
                        {/* Newspaper title badge simulation */}
                        <div className="bg-[#15803d]/90 text-white rounded-md px-2 py-1 text-[11px] font-black uppercase text-center border border-green-500/30 mb-2 font-display inline-block">
                          WORLD CUP
                        </div>
                        <h4 className="text-[12px] font-bold text-white flex items-center gap-1">
                          ⚽ Evento Da Copa Do Mundo
                        </h4>
                      </div>
                    </div>

                    {/* Cover 3: Transmissão De Futebol Com IA Card */}
                    <div 
                      onClick={() => {
                        setSandboxPrompt("Foto cinematográfica de rádio transmissão com torcedores em estádio, retratando inteligência artificial");
                        triggerToast("Sintonizando estilo Transmissão de Futebol!");
                      }}
                      className="group rounded-2xl border border-[#20222f] bg-[#12131a] relative overflow-hidden aspect-[4/3] md:aspect-auto min-h-[240px] transition-all hover:border-[#3c415e] cursor-pointer flex flex-col justify-end p-3.5"
                    >
                      <img 
                        src="https://images.unsplash.com/photo-1540747737956-378724044602?auto=format&fit=crop&q=80&w=400" 
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-all duration-700" 
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent"></div>
                      
                      <div className="relative z-10 text-left w-full">
                        <h4 className="text-[12px] font-bold text-white mb-2 truncate">
                          Transmissão De Futebol Com IA
                        </h4>
                        {/* Status bar from image */}
                        <div className="flex items-center justify-between text-[10px] text-slate-300 border-t border-white/10 pt-1.5">
                          <div className="flex items-center gap-1 truncate max-w-[65px]">
                            <div className="w-4 h-4 rounded-full bg-slate-700 overflow-hidden shrink-0 border border-slate-600 flex items-center justify-center text-[8px] font-bold text-white">雨</div>
                            <span className="truncate text-slate-350">雨上がり</span>
                          </div>
                          <div className="flex items-center gap-2 font-mono shrink-0">
                            <span className="flex items-center gap-0.5"><Eye className="w-3 h-3 text-slate-400" /> 1.2K</span>
                            <span className="flex items-center gap-0.5"><Heart className="w-3 h-3 text-slate-400" /> 139</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Cover 4: GPT Image 2 Card */}
                    <div 
                      onClick={() => {
                        setSandboxPrompt("Fotografia editorial de moda de alta costura com modelo vestindo estampa de grife em passarela parisiense");
                        triggerToast("Sintonizando com GPT Image v2!");
                      }}
                      className="group rounded-2xl border border-[#20222f] bg-[#12131a] relative overflow-hidden aspect-[4/3] md:aspect-auto min-h-[240px] transition-all hover:border-[#3c415e] cursor-pointer flex flex-col justify-end p-3.5"
                    >
                      <img 
                        src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400" 
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-all duration-700" 
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent"></div>
                      
                      <div className="relative z-10 text-left w-full">
                        <h4 className="text-[12px] font-bold text-white mb-2 truncate">
                          GPT Image 2
                        </h4>
                        {/* Status bar from image */}
                        <div className="flex items-center justify-between text-[10px] text-slate-300 border-t border-white/10 pt-1.5">
                          <div className="flex items-center gap-1 truncate max-w-[75px]">
                            <div className="w-4 h-4 rounded-full bg-[#a78bfa] overflow-hidden shrink-0 border border-slate-600 flex items-center justify-center text-[7px] font-black text-black">PP</div>
                            <span className="truncate text-slate-350">PopiPlug Official</span>
                          </div>
                          <div className="flex items-center gap-2 font-mono shrink-0">
                            <span className="flex items-center gap-0.5"><Eye className="w-3 h-3 text-slate-400" /> 407.8K</span>
                            <span className="flex items-center gap-0.5"><Heart className="w-3 h-3 text-slate-400" /> 2.1K</span>
                          </div>
                        </div>
                      </div>
                    </div>

                  </div>
                </div>

                {/* PLATFORM TRUST SIGNALS */}
                <div className="py-6 border-y border-slate-800/80 my-4 text-center space-y-3">
                  <h4 className="text-[11px] text-slate-500 font-mono uppercase tracking-wider">Recomendado por Plataformas Líderes Mundiais</h4>
                  <div className="flex flex-wrap items-center justify-center gap-6 md:gap-10 opacity-60">
                    {[
                      { icon: "🌐", name: "Microsoft" },
                      { icon: "🧠", name: "Minimax" },
                      { icon: "⚡", name: "Civitai" },
                      { icon: "🎨", name: "DeviantArt" },
                      { icon: "📈", name: "Andreessen Horowitz" },
                      { icon: "☁️", name: "Alibaba Cloud" },
                      { icon: "🎬", name: "Kling AI" }
                    ].map((company, idx) => (
                      <div key={idx} className="flex items-center gap-1.5 grayscale hover:grayscale-0 transition-all cursor-pointer">
                        <span className="text-sm">{company.icon}</span>
                        <span className="text-xs font-bold text-slate-300 font-display">{company.name}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* WHAT WILL YOU CREATE TODAY */}
                <div className="space-y-4 pt-4 text-left">
                  <div className="flex justify-between items-end">
                    <div>
                      <h2 className="text-xl font-bold font-display text-white">O Que Você Vai Criar Hoje?</h2>
                      <p className="text-xs text-slate-400">Explore presets e modelos em destaque desenvolvidos pela comunidade em segundos.</p>
                    </div>
                    <div className="flex bg-[#12161F] border border-slate-800 rounded-xl p-0.5">
                      {[
                        { key: "image", label: "Imagens" },
                        { key: "video", label: "Vídeos" },
                        { key: "model", label: "Modelos" }
                      ].map(presetTab => (
                        <button
                          key={presetTab.key}
                          onClick={() => setTodayCreateTab(presetTab.key as any)}
                          className={`px-3 py-1 text-[11px] font-semibold rounded-lg transition-all cursor-pointer ${
                            todayCreateTab === presetTab.key ? "bg-[#1C2331] text-blue-400" : "text-slate-400 hover:text-white"
                          }`}
                        >
                          {presetTab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {/* Imagem preset options */}
                    {todayCreateTab === "image" && [
                      { title: "Referência para Imagem", user: "Lucas", likes: "598.0K", img: "https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&q=80&w=200", prompt: "uma deusa de anime rodeada de luz neon cósmica futurista" },
                      { title: "Selfie de Elevador com IA", user: "じゃがいmo", likes: "1.2K", img: "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&q=80&w=200", prompt: "uma selfie realista em espelho de metal de elevador cyberpunk" },
                      { title: "Selfie de Casal no Espelho", user: "shilliti", likes: "6.0K", img: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200", prompt: "foto de estúdio realista de casal futurista cyberpunk segurando espelho mágico" },
                      { title: "Filtro JoJo", user: "じゃがいmo", likes: "640", img: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200", prompt: "estilo anime vibrante filtro JoJo poses dramáticas cores estouradas" }
                    ].map((p, idx) => (
                      <div key={idx} className="group relative rounded-xl overflow-hidden aspect-square bg-[#0B0E14] border border-slate-800/80 hover:border-slate-700 transition-colors text-left shadow-sm">
                        <img src={p.img} className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500" referrerPolicy="no-referrer" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent flex flex-col justify-end p-3">
                          <p className="text-[11px] font-bold text-white truncate">{p.title}</p>
                          <div className="flex justify-between items-center text-[9px] text-slate-400 mt-1">
                            <span>@{p.user}</span>
                            <span>❤️ {p.likes}</span>
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            setSettings(prev => ({ ...prev, prompt: p.prompt }));
                            setActiveTab(AppTab.GENERATE);
                            triggerToast(`Importado preset ${p.title}!`);
                          }}
                          className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-xs font-bold text-white cursor-pointer"
                        >
                          Usar Preset ✨
                        </button>
                      </div>
                    ))}

                    {/* Vídeo preset options */}
                    {todayCreateTab === "video" && [
                      { title: "Dança de Robô Humanoide", user: "RoboMaster", likes: "125.0K", img: "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&q=80&w=200", prompt: "vídeo de robô futurista dançando em palco esfumaçado com lasers violeta" },
                      { title: "Efeito Fantasma na Estrada", user: "DriverIA", likes: "98K", img: "https://images.unsplash.com/photo-1511919884226-fd3cad34687c?auto=format&fit=crop&q=80&w=200", prompt: "panorâmica rápida de estrada deserta com efeitos de distorção fantasmagórica" },
                      { title: "Voo Rasante de Dragão", user: "GamerVibe", likes: "890.3K", img: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=200", prompt: "vídeo estendido em câmera lenta de dragão de neon sobrevoando arranha-céus" },
                      { title: "Chuva Reversa Holográfica", user: "HoloArt", likes: "12K", img: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200", prompt: "chuva retroativa subindo para o céu com efeitos luminosos roxos de Neon" }
                    ].map((p, idx) => (
                      <div key={idx} className="group relative rounded-xl overflow-hidden aspect-square bg-[#0B0E14] border border-slate-800/80 hover:border-slate-700 transition-colors text-left shadow-sm">
                        <img src={p.img} className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500" referrerPolicy="no-referrer" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent flex flex-col justify-end p-3">
                          <p className="text-[11px] font-bold text-white truncate">{p.title}</p>
                          <div className="flex justify-between items-center text-[9px] text-slate-400 mt-1">
                            <span>@{p.user}</span>
                            <span>❤️ {p.likes}</span>
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            setSettings(prev => ({ ...prev, prompt: p.prompt }));
                            setActiveTab(AppTab.GENERATE);
                            triggerToast(`Importado preset ${p.title}!`);
                          }}
                          className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-xs font-bold text-white cursor-pointer"
                        >
                          Usar Preset ✨
                        </button>
                      </div>
                    ))}

                    {/* Model preset options */}
                    {todayCreateTab === "model" && [
                      { title: "Wan AI Estúdio Místico", user: "WanAI_Official", likes: "2.1M", img: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=200", prompt: "estilo Wan AI estúdio místico luz suave retrato expressivo" },
                      { title: "Flux Pro v4", user: "FluxLabs", likes: "1.4M", img: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200", prompt: "estilo Flux Pro v4 realismo excepcional detalhes na íris textura de pele perfeita" },
                      { title: "Seedream Cinematic Video", user: "DreamStudio", likes: "650K", img: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200", prompt: "vídeo Seedream com movimento lento estético 4k lúmens azuis" },
                      { title: "Kling Motion Estelar", user: "Kling_Lab", likes: "420K", img: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200", prompt: "estilo Kling motion estelar movimento quântico de câmera cinematográfica" }
                    ].map((p, idx) => (
                      <div key={idx} className="group relative rounded-xl overflow-hidden aspect-square bg-[#0B0E14] border border-slate-800/80 hover:border-slate-700 transition-colors text-left shadow-sm">
                        <img src={p.img} className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500" referrerPolicy="no-referrer" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent flex flex-col justify-end p-3">
                          <p className="text-[11px] font-bold text-white truncate">{p.title}</p>
                          <div className="flex justify-between items-center text-[9px] text-slate-400 mt-1">
                            <span>@{p.user}</span>
                            <span>❤️ {p.likes}</span>
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            setSettings(prev => ({ ...prev, prompt: p.prompt }));
                            setActiveTab(AppTab.GENERATE);
                            triggerToast(`Importado preset ${p.title}!`);
                          }}
                          className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-xs font-bold text-white cursor-pointer"
                        >
                          Usar Preset ✨
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* AI CHARACTER FREE CHAT */}
                <div className="space-y-4 pt-4 text-left">
                  <div className="flex justify-between items-end">
                    <div>
                      <h2 className="text-xl font-bold font-display text-white">Chat Gratuito de Personagens IA</h2>
                      <p className="text-xs text-slate-400">Interaja com dezenas de personalidades, namorados virtuais, conselheiros de anime e heróis em roleplays fantásticos.</p>
                    </div>
                    <button 
                      onClick={() => { setActiveTab(AppTab.BUDDY); triggerToast("Sintonizado com PopiBuddy!"); }}
                      className="text-xs text-indigo-400 hover:text-white font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <span>Ver Todos (Mais)</span>
                      <X className="w-3.5 h-3.5 hidden" />
                    </button>
                  </div>

                  <div className="bg-[#12161F] border border-slate-800 rounded-2xl p-6 text-center space-y-4 relative overflow-hidden">
                    <div className="flex flex-wrap justify-center gap-6 md:gap-12 relative z-10">
                      {[
                        { name: "Nadia (Diva)", tag: "Acolhedora", avatar: "👩‍🎤", img: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150", hello: "Olá, inovador! Sabe o que acabei de sonhar hoje? Como está seu processo de criação de IA?" },
                        { name: "Sora Master", tag: "Especialista em Vídeo", avatar: "🤺", img: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150", hello: "Estou aqui para criar vídeos de cair o queixo! Peça um roteiro cinematográfico rápido." },
                        { name: "Cyber Hunter", tag: "Tático de RPG", avatar: "💻", img: "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&q=80&w=150", hello: "Diga-me o seu plano. Qual servidor vamos invadir no plugue cibernético esta noite?" },
                        { name: "Miyu Chan", tag: "Kawaii Neko", avatar: "🐱", img: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150", hello: "Nyaa~! Vamos desenhar ilustrações fofinhas hoje? Você promete usar seus melhores tons de roxo?" },
                        { name: "Eldrin alignment", tag: "Sábio Guerreiro", avatar: "🧙‍♂️", img: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=150", hello: "Muitas eras de sabedoria te esperam na escrita dos Prompts corretos, meu nobre companheiro." }
                      ].map((char, index) => (
                        <div 
                          key={index}
                          onClick={() => {
                            setChatMessages([
                              {
                                id: "welcome-char-" + Date.now(),
                                role: "assistant",
                                content: `✨ **${char.name} conectado!** ✨\n\n"${char.hello}"`,
                                timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                              }
                            ]);
                            setActiveTab(AppTab.BUDDY);
                            triggerToast(`Sintonizado com ${char.name}!`);
                          }}
                          className="group flex flex-col items-center gap-2 cursor-pointer relative"
                        >
                          <div className="w-16 h-16 md:w-20 md:h-20 rounded-full border-2 border-slate-700/80 group-hover:border-blue-500 overflow-hidden relative transition-all shadow-md">
                            <img src={char.img} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            <div className="absolute top-0 right-0 bg-blue-600 rounded-full w-5 h-5 flex items-center justify-center text-[10px] text-white font-bold">{char.avatar}</div>
                          </div>
                          <div>
                            <p className="text-xs font-bold text-white leading-tight group-hover:text-blue-400 transition-colors">{char.name}</p>
                            <span className="text-[9px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded-full border border-slate-700/50 mt-1 inline-block">{char.tag}</span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="pt-4 flex items-center justify-center gap-8 text-xs font-mono text-slate-500 border-t border-slate-800/80 mt-4">
                      <svg className="w-32 h-6 text-blue-500 opacity-40 animate-pulse" viewBox="0 0 100 20">
                        <path d="M0,10 Q10,2 20,10 T40,10 T60,10 T80,10 T100,10" fill="none" stroke="currentColor" strokeWidth="2" />
                      </svg>
                      <span>💬 "Em menos de quatro minutos, sintonize com personagens e crie narrativas..."</span>
                      <svg className="w-32 h-6 text-purple-500 opacity-40 animate-pulse" viewBox="0 0 100 20">
                        <path d="M0,10 Q10,18 20,10 T40,10 T60,10 T80,10 T100,10" fill="none" stroke="currentColor" strokeWidth="2" />
                      </svg>
                    </div>
                  </div>
                </div>

                {/* AI VIDEO SECTION */}
                <div className="space-y-4 pt-4 text-left">
                  <div className="flex justify-between items-end">
                    <div>
                      <h2 className="text-xl font-bold font-display text-white">Vídeo de IA (Seedance Studio)</h2>
                      <p className="text-xs text-slate-400">Gere cortes narrativos, efeitos faciais, loops perfeitos para redes sociais e clipes de vanguarda.</p>
                    </div>
                    <button 
                      onClick={() => { setActiveTab(AppTab.GENERATE); triggerToast("Sintonizado com ferramentas de renderização!"); }}
                      className="text-xs text-indigo-400 hover:text-white font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <span>Mais Ferramentas</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[
                      { title: "Gerador de Vídeo com IA", desc: "Crie narrativas e comerciais cinematográficos a partir de um prompt.", img: "https://images.unsplash.com/photo-1540747737956-378724044602?auto=format&fit=crop&q=80&w=350", prompt: "gerador de vídeo cinematográfico efeitos neons robô" },
                      { title: "Efeito de Dança Facial", desc: "Arraste uma foto estática e faça a pessoa cantar ou dançar de forma hilária.", img: "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&q=80&w=350", prompt: "dança facial expressiva cantando sorrindo sincronia" },
                      { title: "Movimento de Câmera 3D", desc: "Injete movimentos de câmera tridimensionais ultra suaves em fotos.", img: "https://images.unsplash.com/photo-1511919884226-fd3cad34687c?auto=format&fit=crop&q=80&w=350", prompt: "movimento camera 3D zoom imersivo rotação" },
                      { title: "Sincronização Labial com IA", desc: "Traduza discursos com sincronismo vocal absoluto em qualquer voz.", img: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=350", prompt: "dublagem sincronia labial tradução estalante" },
                      { title: "Referência para Vídeo", desc: "Copie as trajetórias de movimento de um vídeo base para sua nova animação.", img: "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&q=80&w=350", prompt: "movimento fluido de referência copiar trajetória" }
                    ].map((vid, idx) => (
                      <div key={idx} className="group relative rounded-2xl overflow-hidden bg-[#1C2331] border border-slate-800 p-4 text-left flex flex-col justify-between hover:border-slate-700 transition-colors shadow-sm">
                        <div className="h-36 bg-[#0B0E14] rounded-xl overflow-hidden relative">
                          <img src={vid.img} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" referrerPolicy="no-referrer" />
                          <span className="absolute bottom-2.5 left-2.5 bg-black/80 px-2 py-0.5 rounded text-[9px] font-mono text-zinc-300">Resolução: 1080p Cine</span>
                        </div>
                        <div className="pt-3">
                          <h4 className="font-bold text-sm text-white group-hover:text-blue-400 transition-colors">{vid.title}</h4>
                          <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">{vid.desc}</p>
                        </div>
                        <button
                          onClick={() => {
                            setSettings(prev => ({ ...prev, prompt: `Estilo ${vid.title}: ${vid.prompt}` }));
                            setActiveTab(AppTab.GENERATE);
                            triggerToast(`Ativado modo: ${vid.title}! ✨`);
                          }}
                          className="mt-4 w-full bg-slate-800 group-hover:bg-blue-600 text-white font-semibold text-xs py-1.5 px-3 rounded-lg transition-colors cursor-pointer"
                        >
                          Plug & Criar 🚀
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* AI IMAGE POWER TOOLS */}
                <div className="space-y-4 pt-4 text-left">
                  <div className="flex justify-between items-end">
                    <div>
                      <h2 className="text-xl font-bold font-display text-white">Ferramentas de Imagem IA</h2>
                      <p className="text-xs text-slate-400">Edite, aumente e remova imperfeições com as ferramentas de processamento mais robustas do mercado.</p>
                    </div>
                    <button 
                      onClick={() => { setActiveTab(AppTab.TOOLS); triggerToast("Sintonizado com ferramentas de design!"); }}
                      className="text-xs text-indigo-400 hover:text-white font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <span>Oficina de Ferramentas</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[
                      { 
                        title: "Melhorar Imagem (Super HD 4K/8K)", 
                        desc: "Restaure texturas pixeladas de imagens antigas ou retratos gerados com IA.", 
                        img: "https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&q=80&w=350", 
                        tool: "upscale" as const
                      },
                      { 
                        title: "Removedor de Fundo Quântico", 
                        desc: "Recorte fundos indesejados automaticamente com canal alfa ultra limpo de fios de cabelo.", 
                        img: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=350", 
                        tool: "bg-remove" as const
                      },
                      { 
                        title: "Filtros IA inteligentes e Face Swap", 
                        desc: "Mescle seu rosto em modelos e personagens emblemáticos em segundos sem distorção.", 
                        img: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=350", 
                        tool: "face-swap" as const
                      }
                    ].map((toolCard, idx) => (
                      <div key={idx} className="group relative rounded-2xl overflow-hidden bg-[#1C2331] border border-slate-800 p-4 text-left flex flex-col justify-between hover:border-slate-700 transition-colors shadow-sm">
                        <div className="h-36 bg-[#0B0E14] rounded-xl overflow-hidden relative">
                          <img src={toolCard.img} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" referrerPolicy="no-referrer" />
                          <span className="absolute top-2 left-2 bg-[#0B0E14]/80 text-purple-400 font-mono text-[9px] px-2 py-0.5 rounded-full border border-purple-500/20">Uso Gratuito</span>
                        </div>
                        <div className="pt-3">
                          <h4 className="font-bold text-sm text-white group-hover:text-blue-400 transition-colors">{toolCard.title}</h4>
                          <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">{toolCard.desc}</p>
                        </div>
                        <button
                          onClick={() => {
                            setSelectedTool(toolCard.tool);
                            setActiveTab(AppTab.TOOLS);
                            triggerToast(`Ativado módulo: ${toolCard.title} ✨`);
                          }}
                          className="mt-4 w-full bg-[#12161F] hover:bg-purple-600 text-white font-semibold text-xs py-1.5 px-3 rounded-lg transition-colors cursor-pointer text-center"
                        >
                          Conectar Ferramenta 🔧
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* AI MODELS LIST BAR */}
                <div className="space-y-4 pt-4 text-left">
                  <div className="border-t border-slate-800/60 pt-6">
                    <h3 className="text-sm font-mono text-slate-500 uppercase tracking-wider mb-3">Modelos e pesos suportados na matriz POPIPLUG AI</h3>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { name: "Veo", cap: "Vídeo 4K Cinematic por Prompt" },
                        { name: "Sora", cap: "Storyboards cinematográficos ultra longos" },
                        { name: "Wan AI", cap: "Retratos orientais e luz volumétrica estética" },
                        { name: "Kling AI", cap: "Movimentos de câmera realísticos excepcionais" },
                        { name: "Plavene", cap: "Modelos 3D de alta performance" },
                        { name: "Vidu", cap: "Sincronização labial inteligente automatizada" },
                        { name: "Nano Banana", cap: "Processamento ultra veloz para protótipos" },
                        { name: "Seedream", cap: "Mistura estonteante de arte conceitual de fantasia" },
                        { name: "Flux AI", cap: "Gerações de textos em letreiros com nitidez cirúrgica" }
                      ].map((badgeModel) => (
                        <button
                          key={badgeModel.name}
                          type="button"
                          onClick={() => {
                            setSelectedModelBadge(badgeModel.name);
                            setSettings(prev => ({ ...prev, model: `POPIPLUG com motor ${badgeModel.name}` }));
                            triggerToast(`Sintonizado com o peso e parâmetros de ${badgeModel.name}!`);
                          }}
                          className={`px-3.5 py-1.5 text-xs rounded-xl font-semibold border transition-all cursor-pointer ${
                            selectedModelBadge === badgeModel.name
                              ? "bg-gradient-to-r from-blue-700 to-purple-700 text-white border-blue-400/50 shadow-md shadow-blue-500/10"
                              : "bg-[#1C2331] text-slate-400 hover:text-slate-200 border-slate-800"
                          }`}
                        >
                          {badgeModel.name}
                        </button>
                      ))}
                    </div>
                    <div className="bg-[#12161F] p-3 rounded-xl border border-slate-800 text-[11px] text-slate-400 mt-2 font-mono flex items-center gap-2">
                      <span className="text-blue-400">⚡ Ativo:</span>
                      <span>{selectedModelBadge} · { [
                        { name: "Veo", cap: "Vídeo 4K Cinematic por Prompt" },
                        { name: "Sora", cap: "Storyboards cinematográficos ultra longos" },
                        { name: "Wan AI", cap: "Retratos orientais e luz volumétrica estética" },
                        { name: "Kling AI", cap: "Movimentos de câmera realísticos excepcionais" },
                        { name: "Plavene", cap: "Modelos 3D de alta performance" },
                        { name: "Vidu", cap: "Sincronização labial inteligente automatizada" },
                        { name: "Nano Banana", cap: "Processamento ultra veloz para protótipos" },
                        { name: "Seedream", cap: "Mistura estonteante de arte conceitual de fantasia" },
                        { name: "Flux AI", cap: "Gerações de textos em letreiros com nitidez cirúrgica" }
                      ].find(b => b.name === selectedModelBadge)?.cap || "Processamento inteligente de vanguarda"}</span>
                    </div>
                  </div>
                </div>

                {/* VIBE COMMUNITY GROUPS */}
                <div className="space-y-4 pt-4 text-left">
                  <div>
                    <h2 className="text-xl font-bold font-display text-white">Escolha sua vibe, entre para uma comunidade</h2>
                    <p className="text-xs text-slate-400">Clique para se juntar aos canais de arte e filtrar o feed da comunidade instantaneamente.</p>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                    {[
                      { title: "Anime", desc: "Garotas de anime fantásticas, magia, mechas e mangá.", count: "232.1k", img: "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&q=80&w=150" },
                      { title: "OC (Original Character)", desc: "Criação de novos avatares, histórias e roupas customizadas.", count: "385.0k", img: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=150" },
                      { title: "Cyberpunk / Peludo", desc: "Artes antropomórficas, ficção urbana e guerreiros cyberpunk.", count: "22.9k", img: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=150" },
                      { title: "Realismo", desc: "Fotografia cinematográfica ultra-realista 8k e moda.", count: "534.0k", img: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150" },
                      { title: "Criaturas & Monstros", desc: "Dragões de fantasia, feras místicas e arquitetura extraterrestre.", count: "10.3k", img: "https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&q=80&w=150" }
                    ].map((group, idx) => (
                      <div 
                        key={idx}
                        onClick={() => {
                          const catMap: any = { "Anime": "Anime", "OC (Original Character)": "Fantasy", "Cyberpunk / Peludo": "Cyberpunk", "Realismo": "Realistic", "Criaturas & Monstros": "Fantasy" };
                          setSelectedCategory(catMap[group.title] || "Todos");
                          triggerToast(`Filtrado feed para o grupo: ${group.title}! ✨`);
                        }}
                        className="group relative rounded-2xl overflow-hidden aspect-[4/5] bg-[#12161f] border border-slate-800 p-4 flex flex-col justify-end text-left hover:border-blue-500/50 cursor-pointer shadow-md transition-all duration-300"
                      >
                        <img src={group.img} className="absolute inset-0 w-full h-full object-cover opacity-35 group-hover:opacity-50 transition-opacity" referrerPolicy="no-referrer" />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E14] via-black/30 to-transparent"></div>
                        <div className="relative z-10 space-y-1">
                          <h4 className="font-bold text-xs md:text-sm text-white">{group.title}</h4>
                          <p className="text-[10px] text-slate-400 leading-tight line-clamp-2">{group.desc}</p>
                          <div className="flex justify-between items-center text-[9px] text-slate-500 pt-1 font-mono">
                            <span>Membros</span>
                            <span className="text-slate-300">👥 {group.count}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* EXPLORE COMMUNITY CREATIONS */}
                <div id="comunidade-feed" className="space-y-4 pt-6 text-left border-t border-slate-800/60 mt-6">
                  <div>
                    <h2 className="text-xl font-bold font-display text-white">Explore Criações da Comunidade de SeaArt POPIPLUG</h2>
                    <p className="text-xs text-slate-400">Explore e use as configurações de difusão de trabalhos reais feitos por nossa comunidade de criadores.</p>
                  </div>

                  {/* Categories Scroll bar */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none">
                    {categoryPresets.map(cat => (
                      <button
                        key={cat}
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-3.5 py-1.5 text-xs rounded-xl font-medium tracking-wide whitespace-nowrap cursor-pointer transition-all duration-200 ${
                          selectedCategory === cat
                            ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/20 border border-indigo-500"
                            : "bg-[#1C2331] text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-slate-800"
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  {/* Grid gallery */}
                  {isLoadingArtworks ? (
                    <div className="py-20 flex flex-col items-center justify-center gap-3">
                      <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
                      <p className="text-xs text-slate-400 font-mono">Carregando galeria de vanguarda...</p>
                    </div>
                  ) : filteredArtworks.length === 0 ? (
                    <div className="py-14 text-center glass-panel rounded-2xl border border-slate-800 max-w-sm mx-auto">
                      <Compass className="w-8 h-8 text-indigo-400/50 mx-auto mb-3" />
                      <h3 className="font-medium text-sm text-slate-300">Nenhuma obra encontrada</h3>
                      <p className="text-xs text-slate-500 mt-1">Tente trocar os termos de busca ou categoria.</p>
                    </div>
                  ) : (
                    <div className="columns-2 md:columns-3 xl:columns-4 gap-4 space-y-4">
                      {filteredArtworks.map(art => (
                        <div
                          key={art.id}
                          onClick={() => setSelectedArtwork(art)}
                          className="break-inside-avoid relative glass-card rounded-2xl overflow-hidden group cursor-pointer border border-[#1e1a3a]/40 hover:border-blue-500/50 transition-all duration-300 shadow-md shadow-black/80"
                        >
                          <img
                            src={art.imageUrl}
                            alt={art.prompt}
                            referrerPolicy="no-referrer"
                            className="w-full h-auto object-cover transform scale-100 group-hover:scale-[1.025] transition-all duration-500 bg-slate-950/80 min-h-[140px]"
                          />

                          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                            <span className="text-[9px] bg-slate-950/80 backdrop-blur-md px-2 py-0.5 rounded text-indigo-300 font-mono tracking-wider border border-white/5">
                              {art.model?.split(" ")[1] || "SDXL"}
                            </span>
                            {art.isCustom && (
                              <span className="text-[9px] bg-purple-900/90 backdrop-blur-md px-2 py-0.5 rounded text-purple-200 font-semibold tracking-wider flex items-center gap-0.5">
                                <Sparkles className="w-2.5 h-2.5" /> Meu Popi
                              </span>
                            )}
                          </div>

                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/70 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4 text-left">
                            <p className="text-[11px] text-slate-100 font-medium line-clamp-3 leading-relaxed">
                              {art.prompt}
                            </p>
                            <div className="h-px bg-slate-800 my-2"></div>
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] text-slate-400 font-mono">
                                by {art.author || "Inovador POPI"}
                              </span>
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={(e) => handleLikes(art.id, e)}
                                  className="p-1 hover:bg-white/10 rounded text-rose-400 cursor-pointer"
                                >
                                  <Heart className="w-3.5 h-3.5 fill-rose-500/40" />
                                </button>
                                
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRemix(art);
                                  }}
                                  className="bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold text-[10px] px-2.5 py-1 rounded hover:opacity-90 flex items-center gap-0.5 cursor-pointer"
                                >
                                  <Sparkles className="w-2.5 h-2.5" /> Remix
                                </button>
                              </div>
                            </div>
                          </div>

                          <div className="p-3 bg-[#12161F] border-t border-slate-800 text-slate-400 text-[10px] flex justify-between items-center group-hover:bg-[#1C2331] transition-colors">
                            <p className="font-medium truncate max-w-[120px]">
                              {art.prompt.substring(0, 24)}...
                            </p>
                            <div className="flex items-center gap-2 text-[9px] font-mono">
                              <span className="flex items-center gap-0.5"><Heart className="w-2.5 h-2.5 text-rose-500" /> {art.likes}</span>
                              <span className="flex items-center gap-0.5"><Eye className="w-2.5 h-2.5 text-indigo-400" /> {art.views}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* TESTIMONIALS SECTION */}
                <div className="space-y-4 pt-6 text-left border-t border-slate-800/80 mt-6">
                  <div>
                    <h2 className="text-xl font-bold font-display text-white">O Que Nossos Usuários Estão Dizendo</h2>
                    <p className="text-xs text-slate-400">Entre para a nossa revolução criativa. Centenas de milhares de designers confiam na POPIPLUG.</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {[
                      { name: "Juliana Ramos", rating: "⭐⭐⭐⭐⭐", quote: "Comecei minha jornada no mundo da IA com este portal, ele atende todas as minhas expectativas e está sempre melhorando, é maravilhoso, eu recomendo muito." },
                      { name: "Anthony Walker", rating: "⭐⭐⭐⭐⭐", quote: "Este app é incrível. Você pode fazer e criar qualquer coisa. Eu uso principalmente para diversão e entretenimento, algumas das coisas que gero me dão muita inspiração." },
                      { name: "Livi", rating: "⭐⭐⭐⭐⭐", quote: "Ouve os clientes! Ótimo site, ótimo serviço, ótima equipe de suporte que me ajudou quando tive problemas, equipe muito prestativa e profissional com um ambiente seguro e amigável." }
                    ].map((user, idx) => (
                      <div key={idx} className="bg-[#12161F] rounded-2xl border border-slate-800 p-5 text-left space-y-2.5 shadow-sm">
                        <div className="text-xs">{(user as any).rating}</div>
                        <p className="text-xs text-slate-300 leading-relaxed font-sans italic">"{user.quote}"</p>
                        <h5 className="text-xs font-bold text-white pt-2 border-t border-slate-800/40">@{user.name}</h5>
                      </div>
                    ))}
                  </div>
                </div>

                {/* APP PROMO SECTION WITH DOWNLOAD LINKS */}
                <div className="bg-gradient-to-r from-blue-900/40 via-purple-900/30 to-[#0B0E14] border border-slate-800 rounded-3xl p-6 md:p-10 text-left grid grid-cols-1 lg:grid-cols-12 gap-8 items-center mt-6">
                  <div className="lg:col-span-8 space-y-4">
                    <span className="text-[10px] bg-blue-500/15 border border-blue-500/30 text-blue-400 px-2.5 py-0.5 rounded-full font-mono uppercase tracking-wider">Multiplataforma</span>
                    <h2 className="font-display font-bold text-2xl md:text-3xl text-white">Baixar SeaArt POPIPLUG App</h2>
                    <p className="text-xs md:text-sm text-slate-400 leading-relaxed">
                      Leve a criatividade para onde quiser com o Aplicativo POPIPLUG AI! Crie imagens, vídeos, áudio, álbuns, personagens de IA e muito mais - tudo na palma da sua mão, grátis e online. Acesse, explore ferramentas avançadas, participe da comunidade criativa de IA e compartilhe suas criações em qualquer lugar.
                    </p>
                    <div className="flex flex-wrap gap-3 pt-2">
                      <button 
                        onClick={() => triggerToast("App nativo prestes a ser disponibilizado para Android na Play Store!")}
                        className="bg-black hover:bg-slate-900 text-white text-xs font-semibold py-2 px-4 rounded-xl border border-slate-800 flex items-center gap-2 cursor-pointer"
                      >
                        🤖 Google Play Download
                      </button>
                      <button 
                        onClick={() => triggerToast("App nativo prestes a ser disponibilizado para iOS na App Store!")}
                        className="bg-black hover:bg-slate-900 text-white text-xs font-semibold py-2 px-4 rounded-xl border border-slate-800 flex items-center gap-2 cursor-pointer"
                      >
                        🍎 Apple App Store Download
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-4 flex flex-col items-center justify-center p-4 bg-[#12161F] border border-slate-800 rounded-2xl space-y-2">
                    <div className="w-32 h-32 bg-gradient-to-br from-blue-500 via-indigo-600 to-purple-600 rounded-xl p-2 relative shadow-lg">
                      <div className="w-full h-full bg-slate-950 rounded-lg flex items-center justify-center text-slate-500 font-mono text-[9px] relative overflow-hidden select-none">
                        <div className="absolute inset-2 grid grid-cols-6 gap-1 opacity-50">
                          {[...Array(36)].map((_, i) => (
                            <div key={i} className={`rounded-sm ${(i * 7 + 12) % 3 === 0 ? "bg-blue-400" : (i * 5 + 9) % 4 === 0 ? "bg-purple-400" : "bg-transparent"}`}></div>
                          ))}
                        </div>
                        <div className="absolute top-2 left-2 w-4 h-4 bg-white rounded-sm"></div>
                        <div className="absolute top-2 right-2 w-4 h-4 bg-white rounded-sm"></div>
                        <div className="absolute bottom-2 left-2 w-4 h-4 bg-white rounded-sm"></div>
                        <span className="relative z-10 text-white font-bold tracking-wider bg-black/80 px-1 rounded">POPIPLUG QR</span>
                      </div>
                    </div>
                    <p className="text-[10px] text-slate-400 font-mono text-center">Escaneie o código QR acima para receber <strong>⚡ 1,240 PlugPoints</strong> grátis!</p>
                  </div>
                </div>

                {/* LANDING PAGE FOOTER */}
                <footer className="border-t border-slate-800/85 pt-10 pb-6 text-left text-xs text-slate-500 space-y-8 mt-12 bg-[#0B0E14] -mx-4 md:-mx-8 px-4 md:px-8">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                    <div className="space-y-3">
                      <h4 className="font-bold text-white text-[13px] font-display">POPIPLUG AI</h4>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        A plataforma estelar de criação e remix de imagens, vídeos e personagens com IA definitiva para inovadores.
                      </p>
                      <div className="flex gap-3 text-slate-400">
                        <span>🐦 Twitter</span>
                        <span>👾 Discord</span>
                        <span>📷 Instagram</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="font-bold text-white text-[13px] font-display">Ferramentas</h4>
                      <ul className="space-y-1.5 text-[11px] text-slate-400">
                        <li className="hover:text-white cursor-pointer" onClick={() => { setSettings(prev => ({ ...prev, prompt: "Retrato realista 4k ultra" })); setActiveTab(AppTab.GENERATE); }}>Gerador de Imagens</li>
                        <li className="hover:text-white cursor-pointer" onClick={() => { setSelectedTool("upscale"); setActiveTab(AppTab.TOOLS); }}>Super Resolução HD</li>
                        <li className="hover:text-white cursor-pointer" onClick={() => { setSelectedTool("bg-remove"); setActiveTab(AppTab.TOOLS); }}>Removedor de Fundo</li>
                        <li className="hover:text-white cursor-pointer" onClick={() => { setSelectedTool("face-swap"); setActiveTab(AppTab.TOOLS); }}>Mesclador Facial</li>
                      </ul>
                    </div>

                    <div className="space-y-2">
                      <h4 className="font-bold text-white text-[13px] font-display">Comunidade</h4>
                      <ul className="space-y-1.5 text-[11px] text-slate-400">
                        <li className="hover:text-white cursor-pointer" onClick={() => { setSelectedCategory("Anime"); triggerToast("Buscando canais de Anime..."); }}>Anime e Mangá</li>
                        <li className="hover:text-white cursor-pointer" onClick={() => { setSelectedCategory("Cyberpunk"); triggerToast("Buscando canais Cyberpunk..."); }}>Cyberpunk & Neon</li>
                        <li className="hover:text-white cursor-pointer" onClick={() => { setSelectedCategory("Fantasy"); triggerToast("Buscando canais de Fantasia..."); }}>Fantasia Mística</li>
                        <li className="hover:text-white cursor-pointer" onClick={() => { setSelectedCategory("Realistic"); triggerToast("Buscando canais de Realismo..."); }}>Retratos Realistas</li>
                      </ul>
                    </div>

                    <div className="space-y-2">
                      <h4 className="font-bold text-white text-[13px] font-display">Ajuda & Segurança</h4>
                      <ul className="space-y-1.5 text-[11px] text-slate-400">
                        <li className="hover:text-white cursor-pointer" onClick={() => triggerToast("Termos de Serviço lidos e aceitos.")}>Termos de Serviço</li>
                        <li className="hover:text-white cursor-pointer" onClick={() => triggerToast("Diretrizes de privacidade ativas.")}>Política de Privacidade</li>
                        <li className="hover:text-white cursor-pointer" onClick={() => { setChatInputValue("Como posso obter suporte para criadores?"); setActiveTab(AppTab.BUDDY); }}>Central de Ajuda/Suporte</li>
                        <li className="hover:text-white cursor-pointer" onClick={() => triggerToast("Envie e-mail para: suporte@popiplug.ai")}>Contato Comercial</li>
                      </ul>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-slate-800/40 flex flex-col sm:flex-row justify-between items-center text-[11px] text-slate-600 gap-3">
                    <p>© 2026 POPIPLUG AI, Inc. Todos os direitos reservados. Plugue-se e decida.</p>
                    <p className="font-mono text-[10px]">Matrix: US-EAST-1 · Port: 3000</p>
                  </div>
                </footer>
              </motion.div>
            )}

            {/* TAB 2: AI ART GENERATOR WORKSPACE */}
            {activeTab === AppTab.GENERATE && (
              <motion.div
                key="tab-generator"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.18 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
              >
                {/* LEFT ADJUSTMENT PANEL (4 COLUMNS) */}
                <div className="lg:col-span-4 glass-panel border border-indigo-950/40 rounded-2xl p-4 md:p-5 text-left space-y-5">
                  <div className="flex items-center gap-2 border-b border-indigo-950/40 pb-3">
                    <Sliders className="w-4 h-4 text-indigo-400" />
                    <h2 className="font-display font-semibold text-sm tracking-wide text-white">
                      Parâmetros do Motor POPIPLUG
                    </h2>
                  </div>

                  {/* 1. Pick a model checkpoint */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-indigo-300 font-mono tracking-wider uppercase block">
                      Modelo Checkpoint / Estilo
                    </label>
                    <select
                      value={settings.model}
                      onChange={(e) => setSettings(prev => ({ ...prev, model: e.target.value }))}
                      className="w-full bg-slate-950/60 border border-indigo-950/50 rounded-xl p-2.5 text-xs text-slate-200 focus:border-indigo-500 outline-none transition-colors"
                    >
                      <option value="POPIPLUG v2.5 Cybernetic">POPIPLUG v2.5 Cybernetic (Neon/Ficção)</option>
                      <option value="POPIPLUG v3.0 Anime">POPIPLUG v3.0 Anime (Glow Místico)</option>
                      <option value="POPIPLUG v2.0 Realism">POPIPLUG v2.0 Realism (Estúdio Pró)</option>
                      <option value="POPIPLUG v4.0 Cinematic">POPIPLUG v4.0 Cinematic (3D Unreal)</option>
                    </select>
                  </div>

                  {/* 2. Aspect Ratio Selectors */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-indigo-300 font-mono tracking-wider uppercase block">
                      Dimensão / Proporção de Tela
                    </label>
                    <div className="grid grid-cols-5 gap-1.5">
                      {[
                        { ratio: "1:1", label: "Quadrado", icon: "▢", w: "h-5 w-5" },
                        { ratio: "9:16", label: "Celular", icon: "▯", w: "h-6 w-3.5" },
                        { ratio: "16:9", label: "Cinema", icon: "▭", w: "h-3.5 w-6" },
                        { ratio: "3:4", label: "Retrato", icon: "縦", w: "h-5 w-4" },
                        { ratio: "4:3", label: "Paisagem", icon: "横", w: "h-4 w-5" }
                      ].map(item => (
                        <button
                          key={item.ratio}
                          type="button"
                          onClick={() => setSettings(prev => ({ ...prev, aspectRatio: item.ratio }))}
                          className={`py-2 rounded-lg text-[10px] flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer border ${
                            settings.aspectRatio === item.ratio
                              ? "bg-slate-900 border-indigo-500 text-indigo-400 shadow-sm shadow-indigo-500/15"
                              : "bg-slate-950/40 border-indigo-950/40 text-slate-400 hover:text-slate-200"
                          }`}
                        >
                          <div className={`border-1.5 border-current rounded flex items-center justify-center ${item.w}`}>
                            <span className="text-[8px] opacity-10 font-sans"></span>
                          </div>
                          <span>{item.ratio}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 3. Negative prompt settings */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <label className="text-[11px] text-indigo-300 font-mono tracking-wider uppercase">
                        Prompt Negativo (Excluir da arte)
                      </label>
                      <span className="text-[9px] text-[#8b5cf6] font-mono leading-none">Auto-Preenchido</span>
                    </div>
                    <textarea
                      value={settings.negativePrompt}
                      onChange={(e) => setSettings(prev => ({ ...prev, negativePrompt: e.target.value }))}
                      rows={3}
                      className="w-full bg-slate-950/60 border border-indigo-950/50 rounded-xl p-2.5 text-[11px] font-mono leading-relaxed text-slate-300 focus:border-indigo-500 outline-none resize-none transition-colors"
                      placeholder="deformed, low quality, worse hands..."
                    />
                  </div>

                  <div className="h-px bg-indigo-950/30"></div>

                  {/* 4. Fine-tuning Sliders */}
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-300 font-mono uppercase tracking-wider">Passos de Amostragem (Steps)</span>
                        <span className="font-bold text-indigo-400 font-mono">{settings.steps}</span>
                      </div>
                      <input
                        type="range"
                        min="10"
                        max="50"
                        value={settings.steps}
                        onChange={(e) => setSettings(prev => ({ ...prev, steps: parseInt(e.target.value) }))}
                        className="w-full h-1 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                      />
                      <p className="text-[9px] text-slate-500 leading-none">Valores mais altos aumentam a nitidez mas consomem mais tempo.</p>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-300 font-mono uppercase tracking-wider">Escala CFG (Fidelidade ao Texto)</span>
                        <span className="font-bold text-indigo-400 font-mono">{settings.cfgScale}</span>
                      </div>
                      <input
                        type="range"
                        step="0.5"
                        min="1"
                        max="15"
                        value={settings.cfgScale}
                        onChange={(e) => setSettings(prev => ({ ...prev, cfgScale: parseFloat(e.target.value) }))}
                        className="w-full h-1 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                      />
                      <p className="text-[9px] text-slate-500 leading-none">Valores altos prendem a IA estritamente à sua frase.</p>
                    </div>
                  </div>

                  {/* 5. Info Tip */}
                  <div className="p-3 bg-[#0a0528]/80 rounded-xl border border-indigo-950/60 leading-normal text-[11px] text-indigo-200 flex gap-2.5 items-start">
                    <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                    <div>
                      O motor quântico POPIPLUG aplica filtros de sub-pixel automatizados com tons violeta e azul profundo por padrão.
                    </div>
                  </div>
                </div>

                {/* RIGHT CREATOR CANVAS (8 COLUMNS) */}
                <div className="lg:col-span-8 flex flex-col space-y-6">
                  {/* GENERATIVE PROMPT FORM WORKSPACE */}
                  <form onSubmit={handleGenerate} className="glass-panel border border-indigo-950/40 rounded-2xl p-4 md:p-6 space-y-4 text-left">
                    <div className="flex justify-between items-center">
                      <span className="text-xs uppercase font-mono tracking-wider text-indigo-300 font-semibold flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-indigo-400" /> Prompbox POPIPLUG AI
                      </span>
                      
                      {/* AI Enhance Prompt Button */}
                      <button
                        type="button"
                        onClick={handleEnhancePrompt}
                        disabled={isEnhancingPrompt}
                        className="bg-indigo-950/60 hover:bg-indigo-900 border border-indigo-500/20 text-indigo-300 text-[10px] md:text-xs py-1 px-3 rounded-lg flex items-center gap-1.5 cursor-pointer transition-all hover:border-indigo-500/50 disabled:opacity-50"
                      >
                        {isEnhancingPrompt ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin text-indigo-400" />
                            <span>Processando Inteligência...</span>
                          </>
                        ) : (
                          <>
                            <Sparkle className="w-3.5 h-3.5 text-indigo-400" />
                            <span>Otimizar Inteligente (Gemini)</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="relative">
                      <textarea
                        value={settings.prompt}
                        onChange={(e) => setSettings(prev => ({ ...prev, prompt: e.target.value }))}
                        rows={4}
                        className="w-full bg-slate-950/70 border border-indigo-950/50 rounded-xl p-3 md:p-4 text-xs md:text-sm text-slate-100 placeholder-slate-400 focus:border-indigo-500/90 focus:ring-1 focus:ring-indigo-500 outline-none leading-relaxed transition-all glowing-border"
                        placeholder="Descreva sua obra de arte cósmica com detalhes ricos... (ex: 'Uma deusa cibernética cercada por borboletas holográficas violetas em uma rua molhada de Tóquio')"
                      />
                    </div>

                    {/* Pre-suggested quick keyword tags */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] text-slate-500 font-mono font-medium tracking-wide mr-1 uppercase">Sugestões rápidas:</span>
                      {[
                        "Estética Cyberpunk neon",
                        "Fotografia cinematográfica ultra-detalhada",
                        "Retrato Anime mágico de fada",
                        "Castelo místico voador no crepúsculo"
                      ].map(presetKeyword => (
                        <button
                          key={presetKeyword}
                          type="button"
                          onClick={() => setSettings(prev => ({ ...prev, prompt: prev.prompt + (prev.prompt ? ", " : "") + presetKeyword }))}
                          className="px-2.5 py-1 bg-slate-900/60 hover:bg-indigo-950/40 border border-slate-800 text-[10px] text-slate-400 hover:text-indigo-300 rounded cursor-pointer transition-all"
                        >
                          + {presetKeyword}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center justify-between border-t border-indigo-950/30 pt-4">
                      <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                        <span>Consome:</span>
                        <strong className="text-indigo-400 font-mono flex items-center gap-0.5">2 ✨ PopiEnergy</strong>
                      </div>
                      
                      {/* Submit Trigger generate button */}
                      <button
                        type="submit"
                        disabled={isGenerating}
                        className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:opacity-95 text-white font-semibold text-xs md:text-sm py-2 px-6 rounded-xl flex items-center gap-2 shadow-lg shadow-indigo-500/20 transition-all cursor-pointer disabled:opacity-50"
                      >
                        {isGenerating ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Convertendo Átomos em Imagem...</span>
                          </>
                        ) : (
                          <>
                            <Zap className="w-4 h-4" />
                            <span>Materializar Obra (Gerar)</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>

                  {/* MAIN FEED / RETURNING ARTWORK STATE SECTOR */}
                  <div className="glass-panel border border-indigo-950/40 rounded-2xl p-5 flex-1 min-h-[300px] flex flex-col justify-between text-left">
                    <h3 className="text-xs uppercase font-mono tracking-wider text-slate-400 mb-4 flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-indigo-400" /> Histórico de Renderização Ativa
                    </h3>

                    {/* RENDER PROGRESS COVER SCREEN */}
                    {isGenerating && (
                      <div className="flex-1 flex flex-col items-center justify-center space-y-6 my-10 max-w-md mx-auto">
                        <div className="relative w-20 h-20">
                          {/* Circle rings */}
                          <div className="absolute inset-0 rounded-full border-2 border-indigo-500/20"></div>
                          <div className="absolute inset-0 rounded-full border-t-2 border-r-2 border-indigo-500 rotate-animate animate-spin"></div>
                          <div className="absolute inset-2 rounded-full border-t-2 border-b-2 border-purple-500 animate-spin" style={{ animationDirection: "reverse", animationDuration: "1.5s" }}></div>
                          <div className="absolute inset-0 flex items-center justify-center text-[10px] font-mono text-indigo-300 font-bold">
                            {generationProgress}%
                          </div>
                        </div>
                        
                        <div className="space-y-2 text-center w-full">
                          <p className="text-xs text-indigo-300 font-mono tracking-wide font-medium">
                            {loadingMsg}
                          </p>
                          <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden border border-slate-800">
                            <div 
                              className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 transition-all duration-300"
                              style={{ width: `${generationProgress}%` }}
                            ></div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* RECENTLY GENERATED SHOWCASE CARDS */}
                    {!isGenerating && lastGeneratedArt && (
                      <div className="bg-[#05031b]/60 border border-indigo-950/60 rounded-2xl p-4 md:p-6 mb-4 grid grid-cols-1 md:grid-cols-12 gap-5">
                        <div className="md:col-span-4 flex items-center justify-center relative overflow-hidden rounded-xl border border-indigo-600/20 max-h-[220px]">
                          <img 
                            src={lastGeneratedArt.imageUrl} 
                            alt={lastGeneratedArt.prompt}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover rounded-xl"
                          />
                          <button
                            onClick={() => setSelectedArtwork(lastGeneratedArt)}
                            className="absolute bottom-2.5 right-2.5 bg-slate-950/80 p-1.5 hover:bg-slate-900 rounded-lg text-white"
                          >
                            <Maximize2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="md:col-span-8 space-y-3 relative flex flex-col justify-between">
                          <div className="space-y-1.5">
                            <span className="text-[9px] font-mono text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                              Gerado de Forma Bem-Sucedida
                            </span>
                            <h4 className="text-sm font-semibold text-white">Sua Obra de Arte</h4>
                            <p className="text-[11px] font-mono leading-relaxed text-slate-300 bg-slate-950/60 p-2.5 rounded-lg select-text border border-indigo-950/30">
                              {lastGeneratedArt.prompt}
                            </p>
                          </div>
                          
                          <div className="flex flex-wrap items-center gap-2 text-xs pt-2">
                            <button
                              onClick={() => copyToClipboard(lastGeneratedArt.prompt, "Prompt")}
                              className="text-indigo-400 font-semibold flex items-center gap-1 hover:text-indigo-300 py-1.5 px-3 bg-indigo-950/30 rounded-lg border border-indigo-950/40"
                            >
                              <Copy className="w-3.5 h-3.5" /> Prompt
                            </button>
                            <a
                              href={lastGeneratedArt.imageUrl}
                              target="_blank"
                              download={`popiplug-art-${lastGeneratedArt.id}.png`}
                              className="text-purple-400 font-semibold flex items-center gap-1 hover:text-purple-300 py-1.5 px-3 bg-purple-950/30 rounded-lg border border-purple-950/40"
                            >
                              <Download className="w-3.5 h-3.5" /> Salvar Obra
                            </a>
                            <button
                              onClick={() => {
                                // Send direct to upscale tool
                                setUpscaleInputImage(lastGeneratedArt.imageUrl);
                                setUpscaleResultUrl(null);
                                setSelectedTool("upscale");
                                setActiveTab(AppTab.TOOLS);
                                triggerToast("Arte direcionada ao Restaurador HD!");
                              }}
                              className="text-indigo-300 flex items-center gap-1 hover:text-indigo-200 py-1.5 px-3 bg-slate-900/60 rounded-lg"
                            >
                              Restaurar HD
                            </button>
                            <button
                              onClick={() => {
                                // Send direct to bg removal
                                setBgInputImage(lastGeneratedArt.imageUrl);
                                setBgResultUrl(null);
                                setSelectedTool("bg-remove");
                                setActiveTab(AppTab.TOOLS);
                                triggerToast("Arte direcionada ao Removedor de Fundo!");
                              }}
                              className="text-indigo-300 flex items-center gap-1 hover:text-indigo-200 py-1.5 px-3 bg-slate-900/60 rounded-lg"
                            >
                              Remover Fundo
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* DEFAULT DECORATIVE TEXT WHEN SCREEN IS EMPTY */}
                    {!isGenerating && !lastGeneratedArt && (
                      <div className="flex-1 flex flex-col items-center justify-center text-center my-14 max-w-xs mx-auto">
                        <div className="w-12 h-12 rounded-xl bg-indigo-950/60 border border-indigo-800/40 flex items-center justify-center mb-3">
                          <ImageIcon className="w-6 h-6 text-indigo-400" />
                        </div>
                        <p className="text-xs text-slate-300 leading-normal font-medium">Você ainda não gerou nenhuma arte nesta sessão.</p>
                        <p className="text-[11px] text-slate-500 mt-1">Configure seus parâmetros ou digite sua visão estelar acima e clique em <strong>Materializar</strong>.</p>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {/* TAB 3: DESIGN AI TOOLS OFFICE (FACE SWAP / BG REMOVER / HD RESTORE) */}
            {activeTab === AppTab.TOOLS && (
              <motion.div
                key="tab-tools"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.18 }}
                className="space-y-6"
              >
                {/* Visual Tool Switcher Header */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {[
                    { id: "bg-remove", name: "Recortador de Fundo", desc: "Isola elementos e extrai arquivos transparentes", icon: <Scissors className="w-5 h-5" /> },
                    { id: "face-swap", name: "Fusão de Rostos / Swapper", desc: "Fusão inteligente de faces", icon: <ImagePlay className="w-5 h-5" /> },
                    { id: "upscale", name: "Restaurador HD Ultra", desc: "Super-resolução com realce de texturas", icon: <Sparkles className="w-5 h-5" /> }
                  ].map(tool => (
                    <button
                      key={tool.id}
                      onClick={() => setSelectedTool(tool.id as any)}
                      className={`p-4 rounded-2xl border text-left cursor-pointer transition-all ${
                        selectedTool === tool.id
                          ? "bg-slate-900 border-indigo-500 text-white shadow-md shadow-indigo-500/10 glowing-border-blue"
                          : "bg-slate-950/40 border-indigo-950/40 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      <div className={`p-2 rounded-lg inline-block mb-3 ${selectedTool === tool.id ? "bg-indigo-600 text-white" : "bg-indigo-950/60 text-indigo-400"}`}>
                        {tool.icon}
                      </div>
                      <h3 className="font-display font-bold text-sm tracking-wide text-white">{tool.name}</h3>
                      <p className="text-[11px] text-slate-400 leading-normal mt-1">{tool.desc}</p>
                    </button>
                  ))}
                </div>

                {/* Sub-interfaces render active */}
                
                {/* TOOL A: BACKGROUND REMOVER */}
                {selectedTool === "bg-remove" && (
                  <div className="glass-panel border border-indigo-950/40 rounded-2xl p-5 md:p-8 text-left grid grid-cols-1 lg:grid-cols-2 gap-8 items-start relative overflow-hidden">
                    
                    {/* Laser scanning visualization helper */}
                    {bgIsProcessing && (
                      <div className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-purple-500 to-transparent top-0 animate-bounce"></div>
                    )}

                    <div className="space-y-4">
                      <div>
                        <span className="text-[10px] font-mono tracking-wider text-purple-400 uppercase font-semibold">Tecnologia Smart Cut</span>
                        <h2 className="font-display font-bold text-lg text-white">Remover Fundo no POPIPLUG</h2>
                        <p className="text-xs text-slate-400 leading-relaxed mt-1">
                          Nosso modelo analisa o contraste cromático e separa o objeto principal criando um canal alfa de alta precisão. Selecione um exemplo rápido fictício ou utilize seu próprio:
                        </p>
                      </div>

                      {/* Pick quickly from preloaded ones */}
                      <div className="space-y-1.5 pt-2">
                        <span className="text-[10px] text-slate-500 font-mono tracking-wider uppercase block">Testar com amostras de arte cósmicas:</span>
                        <div className="grid grid-cols-3 gap-2">
                          {bgTemplates.map((itemUrl, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => { setBgInputImage(itemUrl); setBgResultUrl(null); }}
                              className={`rounded-lg overflow-hidden border cursor-pointer h-16 ${
                                bgInputImage === itemUrl ? "border-indigo-500 ring-1 ring-indigo-500" : "border-indigo-950"
                              }`}
                            >
                              <img src={itemUrl} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="border-2 border-dashed border-indigo-950 rgb(13, 10, 31, 0.4) rounded-xl p-6 text-center hover:border-indigo-500/50 transition-colors">
                        <Upload className="w-6 h-6 text-indigo-400 mx-auto mb-2" />
                        <p className="text-xs text-slate-300">Arraste seu arquivo aqui ou clique para selecionar</p>
                        <p className="text-[10px] text-slate-500 mt-1">Suporta PNG ou JPG de até 10MB.</p>
                        <input 
                          type="file" 
                          accept="image/*" 
                          onChange={(e) => {
                            if (e.target.files?.[0]) {
                              const reader = new FileReader();
                              reader.onload = (ev) => {
                                if (ev.target?.result) {
                                  setBgInputImage(ev.target.result as string);
                                  setBgResultUrl(null);
                                }
                              };
                              reader.readAsDataURL(e.target.files[0]);
                            }
                          }}
                          className="opacity-0 absolute" 
                          id="bg_input_file"
                        />
                        <label htmlFor="bg_input_file" className="mt-3 inline-block bg-indigo-950 hover:bg-indigo-900 border border-indigo-500/20 text-indigo-300 text-[10px] py-1 px-3.5 rounded cursor-pointer transition-colors">
                          Selecionar do Computador
                        </label>
                      </div>

                      <div className="flex justify-between items-center pt-2">
                        <span className="text-[11px] text-slate-400 font-mono">Custo: <strong className="text-indigo-400">1 ✨ PopiEnergy</strong></span>
                        <button
                          onClick={handleRemoveBackground}
                          disabled={!bgInputImage || bgIsProcessing}
                          className="bg-indigo-600 hover:bg-indigo-500 border border-indigo-500 text-white text-xs font-semibold py-2 px-5 rounded-lg flex items-center gap-1.5 transition-all disabled:opacity-50"
                        >
                          {bgIsProcessing ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Procesando...
                            </>
                          ) : (
                            <>
                              <Scissors className="w-3.5 h-3.5" /> Recortar Fundo do Objeto
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Result screen */}
                    <div className="bg-[#02000c]/80 border border-indigo-950/60 rounded-xl p-4 min-h-[280px] flex flex-col items-center justify-center text-center relative overflow-hidden">
                      {bgIsProcessing ? (
                        <div className="space-y-3">
                          <Loader2 className="w-8 h-8 text-purple-400 animate-spin mx-auto" />
                          <p className="text-xs text-slate-400 font-mono">Delineando fronteiras de canal alfa...</p>
                        </div>
                      ) : bgResultUrl ? (
                        <div className="w-full space-y-4">
                          <span className="text-[9px] bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 px-2 py-0.5 rounded font-mono">
                            Removido perfeitamente
                          </span>
                          
                          {/* Transparent Checkered pattern background representation */}
                          <div className="w-full max-h-[220px] rounded-lg overflow-hidden border border-indigo-950 flex items-center justify-center" style={{ backgroundImage: "radial-gradient(#1e1145 20%, transparent 20%), radial-gradient(#1e1145 20%, transparent 20%)", backgroundColor: "#090514", backgroundSize: "16px 16px", backgroundPosition: "0 0, 8px 8px" }}>
                            <img src={bgResultUrl} className="max-h-[180px] object-contain opacity-95 transition-all shadow-xl" referrerPolicy="no-referrer" />
                          </div>

                          <div className="flex justify-center gap-3">
                            <a 
                              href={bgResultUrl} 
                              download="popiplug_transparente.png"
                              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold py-1.5 px-4 rounded-md inline-flex items-center gap-1"
                            >
                              <Download className="w-3.5 h-3.5" /> Baixar PNG Transparente
                            </a>
                            <button 
                              onClick={() => { setBgInputImage(null); setBgResultUrl(null); }}
                              className="bg-slate-900 border border-indigo-950 text-slate-400 text-xs py-1.5 px-3 rounded-md hover:text-white"
                            >
                              Limpar
                            </button>
                          </div>
                        </div>
                      ) : bgInputImage ? (
                        <div className="space-y-4">
                          <p className="text-xs text-slate-400">Imagem carregada. Clique em <strong>Recortar Fundo</strong>.</p>
                          <img src={bgInputImage} className="max-h-[180px] object-contain rounded-lg border border-indigo-950/60" referrerPolicy="no-referrer" />
                        </div>
                      ) : (
                        <div className="text-slate-500 space-y-2">
                          <ImageIcon className="w-10 h-10 mx-auto opacity-30 text-indigo-400" />
                          <p className="text-xs">O resultado com canal alfa transparente aparecerá aqui</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* TOOL B: FACE SWAP / SWAPPER */}
                {selectedTool === "face-swap" && (
                  <div className="glass-panel border border-indigo-950/40 rounded-2xl p-5 md:p-8 text-left grid grid-cols-1 lg:grid-cols-2 gap-8 items-start relative overflow-hidden">
                    <div className="space-y-5">
                      <div>
                        <span className="text-[10px] font-mono tracking-wider text-purple-400 uppercase font-semibold">Motor Integrado de Swapanalysis</span>
                        <h2 className="font-display font-bold text-lg text-white">Fusão Facial POPI</h2>
                        <p className="text-xs text-slate-400 leading-relaxed mt-1">
                          Troque rostos de fotografias de forma realista mantendo iluminação, cores e inclinações perfeitamente. Selecione uma base (cenário) e o novo rosto para mesclar:
                        </p>
                      </div>

                      {/* Double slot selectors */}
                      <div className="grid grid-cols-2 gap-4">
                        {/* Box 1 Target base */}
                        <div className="space-y-1.5">
                          <span className="text-[10px] text-slate-500 font-mono tracking-wide uppercase block">1. Foto Cenário (Base)</span>
                          <div className="grid grid-cols-2 gap-1.5">
                            {faceSwapTargets.map((item, id) => (
                              <button
                                key={id}
                                onClick={() => { setSwapTargetImage(item); setSwapResultUrl(null); }}
                                className={`rounded-lg overflow-hidden h-14 border cursor-pointer ${swapTargetImage === item ? "border-indigo-500 ring-1 ring-indigo-500" : "border-indigo-950"}`}
                              >
                                <img src={item} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Box 2 Face to plant */}
                        <div className="space-y-1.5">
                          <span className="text-[10px] text-slate-500 font-mono tracking-wide uppercase block">2. Novo Rosto</span>
                          <div className="grid grid-cols-2 gap-1.5">
                            {faceSwapFaces.map((item, id) => (
                              <button
                                key={id}
                                onClick={() => { setSwapFaceImage(item); setSwapResultUrl(null); }}
                                className={`rounded-lg overflow-hidden h-14 border cursor-pointer ${swapFaceImage === item ? "border-indigo-500 ring-1 ring-indigo-500" : "border-indigo-950"}`}
                              >
                                <img src={item} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-between items-center border-t border-indigo-950/30 pt-4">
                        <span className="text-[11px] text-slate-400 font-mono">Consome: <strong className="text-indigo-400">3 ✨ PopiEnergy</strong></span>
                        <button
                          onClick={handleFaceSwapAction}
                          disabled={!swapTargetImage || !swapFaceImage || swapIsProcessing}
                          className="bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-500 text-xs font-semibold py-2 px-5 rounded-lg flex items-center gap-1.5 transition-all disabled:opacity-50"
                        >
                          {swapIsProcessing ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Fundindo Rostos...
                            </>
                          ) : (
                            <>
                              <RefreshCw className="w-3.5 h-3.5" /> Executar Fusão de Rosto
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Face Swap Output Panel */}
                    <div className="bg-[#02000c]/80 border border-indigo-950/60 rounded-xl p-4 min-h-[280px] flex flex-col items-center justify-center text-center relative overflow-hidden">
                      {swapIsProcessing ? (
                        <div className="space-y-4 max-w-xs">
                          {/* Face keypoints mesh simulation indicator */}
                          <div className="grid grid-cols-3 gap-1 w-12 mx-auto animate-pulse">
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(dot => (
                              <div key={dot} className="w-1.5 h-1.5 rounded-full bg-purple-500"></div>
                            ))}
                          </div>
                          <p className="text-xs text-indigo-300 font-mono">Mapeando 128 pontos faciais e adaptando luminescência...</p>
                        </div>
                      ) : swapResultUrl ? (
                        <div className="w-full space-y-4">
                          <span className="text-[9px] bg-purple-500/15 border border-purple-500/30 text-purple-400 px-2 py-0.5 rounded font-mono">
                            Combinação realista obtida
                          </span>
                          
                          <div className="w-full max-h-[220px] rounded-lg overflow-hidden border border-indigo-950 flex items-center justify-center relative bg-indigo-950">
                            {/* Face blended simulated preview: standard face target fitted with gorgeous face image thumbnail inset */}
                            <img src={swapResultUrl} className="max-h-[200px] object-cover rounded-lg shadow-xl opacity-90 filter brightness-[1.05]" referrerPolicy="no-referrer" />
                            <div className="absolute top-2.5 right-2.5 w-12 h-12 rounded-full border border-indigo-500 overflow-hidden shadow-lg animate-pulse">
                              <img src={swapFaceImage || ""} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            </div>
                          </div>

                          <div className="flex justify-center gap-3">
                            <a 
                              href={swapResultUrl} 
                              download="popiplug_faceswap_mesclado.jpg"
                              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold py-1.5 px-4 rounded-md inline-flex items-center gap-1"
                            >
                              <Download className="w-3.5 h-3.5" /> Baixar Imagem Fusão
                            </a>
                            <button 
                              onClick={() => { setSwapTargetImage(null); setSwapFaceImage(null); setSwapResultUrl(null); }}
                              className="bg-slate-900 border border-indigo-950 text-slate-400 text-xs py-1.5 px-3 rounded-md hover:text-white"
                            >
                              Limpar
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="text-slate-500 space-y-2">
                          <User className="w-10 h-10 mx-auto opacity-30 text-indigo-400" />
                          <p className="text-xs">Sua nova fotografia com face substituída aparecerá aqui</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* TOOL C: HD UPSCALER */}
                {selectedTool === "upscale" && (
                  <div className="glass-panel border border-indigo-950/40 rounded-2xl p-5 md:p-8 text-left grid grid-cols-1 lg:grid-cols-2 gap-8 items-start relative overflow-hidden">
                    <div className="space-y-4">
                      <div>
                        <span className="text-[10px] font-mono tracking-wider text-purple-400 uppercase font-semibold">Super Resolução Sub-Pixel</span>
                        <h2 className="font-display font-bold text-lg text-white">Restaurador Ultra HD 4K/8K</h2>
                        <p className="text-xs text-slate-400 leading-relaxed mt-1">
                          Aumente a resolução de imagens pixeladas ou geradas por IA restaurando texturas de pele, cabelos, olhos ou materiais de forma inteligente sem deformar.
                        </p>
                      </div>

                      {/* Drop base selection quick */}
                      <div className="space-y-1.5 pt-1">
                        <span className="text-[10px] text-slate-500 font-mono tracking-wider uppercase block">Carregar Amostra Rápida para testar o ampliador:</span>
                        <div className="grid grid-cols-3 gap-2">
                          {bgTemplates.map((imgItem, id) => (
                            <button
                              key={id}
                              onClick={() => { setUpscaleInputImage(imgItem); setUpscaleResultUrl(null); }}
                              className={`rounded-lg overflow-hidden h-14 border cursor-pointer ${upscaleInputImage === imgItem ? "border-indigo-500" : "border-indigo-950"}`}
                            >
                              <img src={imgItem} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex justify-between items-center border-t border-indigo-950/30 pt-4">
                        <span className="text-[11px] text-slate-400 font-mono">Consome: <strong className="text-indigo-400">1 ✨ PopiEnergy</strong></span>
                        <button
                          onClick={handleUpscaleAction}
                          disabled={!upscaleInputImage || upscaleIsProcessing}
                          className="bg-indigo-600 hover:bg-indigo-500 border border-indigo-500 text-white text-xs font-semibold py-2 px-5 rounded-lg flex items-center gap-1.5 transition-all disabled:opacity-50"
                        >
                          {upscaleIsProcessing ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Processando texturas...
                            </>
                          ) : (
                            <>
                              <ArrowRight className="w-3.5 h-3.5" /> Ampliar para Ultra HD
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Upscale Compare Result screen */}
                    <div className="bg-[#02000c]/80 border border-indigo-950/60 rounded-xl p-4 min-h-[280px] flex flex-col items-center justify-center text-center relative overflow-hidden">
                      {upscaleIsProcessing ? (
                        <div className="space-y-3">
                          <Loader2 className="w-8 h-8 text-indigo-400 animate-spin mx-auto" />
                          <p className="text-xs text-slate-400 font-mono">Injetando pixels matemáticos de alta definição...</p>
                        </div>
                      ) : upscaleResultUrl ? (
                        <div className="w-full space-y-4">
                          <span className="text-[9px] bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 px-2 py-0.5 rounded font-mono">
                            Ampliador 4X Ativado
                          </span>
                          
                          {/* Split screen comparison interactive slider */}
                          <div className="w-full h-[200px] rounded-lg overflow-hidden border border-indigo-950 relative">
                            {/* Left Image (Blurry original representation) */}
                            <img src={upscaleResultUrl} className="absolute inset-0 w-full h-full object-cover filter blur-[2px]" referrerPolicy="no-referrer" />
                            
                            {/* Right Image (HD detailed representation) in clipped div */}
                            <div 
                              className="absolute inset-y-0 right-0 overflow-hidden border-l border-indigo-500"
                              style={{ left: `${upscaleComparisonSlider}%` }}
                            >
                              <img 
                                src={upscaleResultUrl} 
                                className="absolute top-0 right-0 h-full w-full object-cover filter contrast-[1.05]" 
                                style={{ width: "100%", maxWidth: "none" }}
                                referrerPolicy="no-referrer"
                              />
                            </div>

                            {/* Label tags over slider */}
                            <div className="absolute top-2 left-2 bg-slate-950/80 px-2 py-0.5 rounded text-[8px] font-mono whitespace-nowrap">Original (SD)</div>
                            <div className="absolute top-2 right-2 bg-indigo-900/80 px-2 py-0.5 rounded text-[8px] font-mono whitespace-nowrap border border-indigo-500/30">POPIPLUG IA (HD)</div>

                            {/* Range Selector slider bar inside image */}
                            <input 
                              type="range" 
                              min="0" 
                              max="100" 
                              value={upscaleComparisonSlider} 
                              onChange={(e) => setUpscaleComparisonSlider(parseInt(e.target.value))}
                              className="absolute inset-x-0 bottom-4 w-11/12 mx-auto h-1 rounded appearance-none bg-indigo-950 accent-indigo-500 opacity-60 hover:opacity-100 transition-opacity cursor-ew-resize"
                            />
                            <div className="absolute bottom-2 left-0 right-0 text-[8px] text-slate-400 text-center font-mono select-none pointer-events-none">Arraste o slider abaixo para comparar</div>
                          </div>

                          <div className="flex justify-center gap-2">
                            <a 
                              href={upscaleResultUrl} 
                              download="popiplug_magnified_hd.jpg"
                              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold py-1.5 px-4 rounded-md inline-flex items-center gap-1"
                            >
                              <Download className="w-3.5 h-3.5" /> Baixar Imagem Super HD
                            </a>
                            <button 
                              onClick={() => { setUpscaleInputImage(null); setUpscaleResultUrl(null); }}
                              className="bg-slate-900 border border-indigo-950 text-slate-400 text-xs py-1.5 px-3 rounded-md hover:text-white"
                            >
                              Limpar
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="text-slate-500 space-y-2">
                          <Sparkles className="w-10 h-10 mx-auto opacity-30 text-indigo-400" />
                          <p className="text-xs">O comparador de super-resolução aparecerá aqui.</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* TAB 4: CHAT WITH POPIBUDDY APPRENTICE KEYMASTER */}
            {activeTab === AppTab.BUDDY && (
              <motion.div
                key="tab-buddy"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.18 }}
                className="glass-panel border border-indigo-950/40 rounded-2xl flex flex-col h-[calc(100vh-175px)] relative overflow-hidden text-left"
              >
                {/* Chat header panel */}
                <div className="px-4 py-3 bg-slate-950/60 border-b border-indigo-950/40 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center font-bold border border-indigo-500 shadow-md shadow-indigo-500/10">
                      <MessageSquare className="w-5 h-5 text-indigo-200" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white leading-snug">PopiBuddy Consultant AI</p>
                      <p className="text-[10px] text-indigo-400 font-medium">Seu engenheiro especialista em Prompts para Imagen e SDXL</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 bg-[#0a0628] border border-indigo-500/20 py-1 px-3 rounded-lg text-[10px] font-mono text-indigo-300">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span>ONLINE (Gemini v3.5)</span>
                  </div>
                </div>

                {/* Chat message dialog list container */}
                <div className="flex-1 p-4 overflow-y-auto space-y-4">
                  {chatMessages.map(msg => (
                    <div
                      key={msg.id}
                      className={`flex gap-3 max-w-[85%] ${msg.role === "user" ? "ml-auto flex-row-reverse" : "mr-auto"}`}
                    >
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 shadow ${
                        msg.role === "user" ? "bg-purple-600 text-white" : "bg-indigo-900 text-indigo-200 border border-indigo-500"
                      }`}>
                        {msg.role === "user" ? <User className="w-3.5 h-3.5" /> : "PB"}
                      </div>
                      
                      <div className="space-y-1">
                        <div className={`px-4 py-2.5 rounded-2xl text-xs md:text-[13px] leading-relaxed select-text whitespace-pre-wrap ${
                          msg.role === "user" 
                            ? "bg-purple-600 text-white rounded-tr-none" 
                            : "bg-[#0c0825]/90 text-slate-200 border border-indigo-950/80 rounded-tl-none shadow-md"
                        }`}>
                          {msg.content}
                        </div>
                        <p className={`text-[9px] text-slate-500 ${msg.role === "user" ? "text-right" : "text-left"}`}>
                          {msg.timestamp}
                        </p>
                      </div>
                    </div>
                  ))}

                  {/* Typing Simulator Log */}
                  {chatIsTyping && (
                    <div className="flex gap-3 mr-auto items-center">
                      <div className="w-7 h-7 rounded-full bg-indigo-900 text-indigo-300 border border-indigo-500 flex items-center justify-center text-[10px] font-bold shrink-0">
                        PB
                      </div>
                      <div className="bg-[#0b0824] border border-indigo-950 px-4 py-2.5 rounded-2xl rounded-tl-none flex items-center gap-1">
                        <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }}></div>
                        <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }}></div>
                        <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }}></div>
                      </div>
                    </div>
                  )}

                  <div ref={chatEndRef} />
                </div>

                {/* Suggested prompt quick templates inside chat */}
                <div className="px-4 py-2 bg-slate-950/40 border-t border-indigo-950/20 flex gap-2 overflow-x-auto scrollbar-none text-[10px]">
                  <span className="text-slate-500 whitespace-nowrap self-center font-mono">Dicas rápidas:</span>
                  {[
                    "Crie um prompt sobre uma cidade cyberpunk flutuante",
                    "Quais são os melhores comandos de lentes de câmeras virtuais?",
                    "Como criar rostos realísticos na inteligência artificial?"
                  ].map(tip => (
                    <button
                      key={tip}
                      onClick={() => setChatInputValue(tip)}
                      className="px-2.5 py-1 bg-[#09051c] hover:bg-indigo-950 text-indigo-300 border border-indigo-950/50 rounded-lg whitespace-nowrap cursor-pointer transition-colors"
                    >
                      {tip}
                    </button>
                  ))}
                </div>

                {/* Chat text box input area form */}
                <form onSubmit={handleChatSubmit} className="p-3 bg-slate-950/85 border-t border-indigo-950/40 flex gap-2">
                  <input
                    type="text"
                    value={chatInputValue}
                    onChange={(e) => setChatInputValue(e.target.value)}
                    placeholder="Pergunte ao PopiBuddy..."
                    className="flex-1 bg-slate-900 border border-indigo-950/60 rounded-xl px-4 py-2.5 text-xs text-slate-100 placeholder-slate-400 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none leading-relaxed transition-all"
                  />
                  <button
                    type="submit"
                    className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-5 rounded-xl text-xs flex items-center gap-1 cursor-pointer transition-all shadow-md shadow-indigo-500/10"
                  >
                    <span>Enviar</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </form>
              </motion.div>
            )}

          </AnimatePresence>
        </div>
      </main>

      {/* OVERLAY ARTWORK MODAL DETAIL SCREEN */}
      <AnimatePresence>
        {selectedArtwork && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedArtwork(null)}
            className="fixed inset-0 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 md:p-8 z-50 overflow-y-auto"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#040212] border border-indigo-950/80 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto text-left grid grid-cols-1 md:grid-cols-12 gap-6 p-5 md:p-8 relative shadow-2xl glowing-border"
            >
              <button
                onClick={() => setSelectedArtwork(null)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-900 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Left Column Image Cover */}
              <div className="md:col-span-6 flex items-center justify-center bg-indigo-950/20 border border-indigo-950 rounded-xl overflow-hidden max-h-[440px]">
                <img
                  src={selectedArtwork.imageUrl}
                  alt={selectedArtwork.prompt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain max-h-[440px]"
                />
              </div>

              {/* Right Column Prompts Data */}
              <div className="md:col-span-6 space-y-5 flex flex-col justify-between">
                <div className="space-y-4">
                  <div>
                    <span className="text-[9px] font-mono bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 px-2 py-0.5 rounded mr-2 inline-block">
                      {selectedArtwork.model}
                    </span>
                    <span className="text-[9px] font-mono bg-slate-900 text-slate-400 px-2 py-0.5 rounded inline-block uppercase">
                      PROPORÇÃO: {selectedArtwork.aspectRatio}
                    </span>

                    <h2 className="font-display font-bold text-lg text-white mt-2 leading-snug">Detalhes do Projeto POPIPLUG</h2>
                    <p className="text-[10px] text-slate-500 font-mono">ID: {selectedArtwork.id}</p>
                  </div>

                  {/* PROMPT SHOW */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-indigo-400 font-mono font-medium tracking-wide uppercase">Prompt de Geração (Texto)</span>
                      <button
                        onClick={() => copyToClipboard(selectedArtwork.prompt, "Prompt")}
                        className="text-[10px] text-indigo-300 hover:text-white flex items-center gap-0.5 p-1 bg-slate-900 rounded"
                      >
                        <Copy className="w-3 h-3" /> Copiar
                      </button>
                    </div>
                    <div className="bg-slate-950/80 p-3 rounded-lg text-xs leading-relaxed text-slate-300 border border-indigo-950/50 select-all font-mono">
                      {selectedArtwork.prompt}
                    </div>
                  </div>

                  {/* NEGATIVE PROMPT SHOW */}
                  {selectedArtwork.negativePrompt && (
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-zinc-400 font-mono font-medium tracking-wide uppercase">Prompt Negativo</span>
                        <button
                          onClick={() => copyToClipboard(selectedArtwork.negativePrompt, "Prompt Negativo")}
                          className="text-[10px] text-zinc-400 hover:text-white flex items-center gap-0.5 p-1 bg-slate-900 rounded"
                        >
                          <Copy className="w-3.5 h-3.5" /> Copiar
                        </button>
                      </div>
                      <div className="bg-slate-950/80 p-3 rounded-lg text-xs leading-relaxed text-slate-400 border border-indigo-950/20 select-all font-mono">
                        {selectedArtwork.negativePrompt}
                      </div>
                    </div>
                  )}

                  {/* Stats numbers */}
                  <div className="flex gap-4 text-xs font-mono text-slate-500 pt-1">
                    <span>Likes: <strong className="text-rose-400">{selectedArtwork.likes}</strong></span>
                    <span>Views: <strong className="text-indigo-400">{selectedArtwork.views}</strong></span>
                    <span>Categoria: <strong className="text-purple-400 uppercase">{selectedArtwork.category}</strong></span>
                  </div>
                </div>

                {/* Modal Footer Remix button */}
                <div className="flex items-center gap-3 pt-4 border-t border-indigo-950/30">
                  <button
                    onClick={() => {
                      handleRemix(selectedArtwork);
                      setSelectedArtwork(null);
                    }}
                    className="flex-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:brightness-105 text-white font-bold text-xs md:text-sm py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 shadow shadow-indigo-500/10 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 animate-bounce" />
                    <span>Importar Projeto (Remix)</span>
                  </button>
                  <a
                    href={selectedArtwork.imageUrl}
                    target="_blank"
                    referrerPolicy="no-referrer"
                    className="bg-slate-900 border border-indigo-950 text-slate-300 p-2.5 rounded-xl hover:text-white hover:bg-slate-800 shrink-0"
                    title="Baixar Obra Completa"
                  >
                    <Download className="w-4.5 h-4.5" />
                  </a>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* QUICK FLOATING TOAST FEEDBACK PANEL */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-6 right-6 bg-[#0c0827] border border-indigo-500/80 rounded-xl px-4 py-3 text-xs text-indigo-300 z-50 flex items-center gap-2.5 font-medium shadow-xl glowing-border"
          >
            <Sparkles className="w-4 h-4 text-indigo-400 rotate-12" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
