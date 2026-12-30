import { useEffect, useMemo, useState } from 'react'
import { supabase } from './supabaseClient'

/* Logo: thin yellow "1" connected to a green "9" shaped as a work helmet.
   Rendered as text here so it works everywhere without an image asset. */
const FEE = 0.15 // 15% flat; worker receives 85%. Hidden on the feed, shown only at bid acceptance.

type Gig = {
  id: string; title: string; category: string; budget: number; city: string;
  location_type: 'Remote' | 'Di lokasi'; gig_type: 'Single' | 'Multi Spot';
  spots: number; filled: number; deadline: string; description: string;
  is_business?: boolean; business_name?: string; poster_email?: string; created_at: string;
}
type Bid = { id: string; gig_id: string; bidder: string; amount: number; message: string; status?: string }
type Worker = { id: string; name: string; headline: string; skills: string[]; rate: number; rating: number; completed: number; portfolio: string }
type ChatMsg = { id: string; gig_id: string; sender: string; body: string; created_at: string }
type JagoanProfile={email:string;headline:string;skills:string;rate:number;city?:string}
type CallRequest={id:string;client_email:string;worker_email:string;title:string;budget:number;message?:string;status:string}
type AdminTx = { bid_id: string; gig_id: string; title: string; juragan_email: string; jagoan_email: string; amount: number; bid_status: string; payment_status?: string; transfer_amount?: number; created_at: string }
type UserProfile = { email: string; user_no: number; username: string; display_name?: string }
type Payment = { id: string; gig_id: string; juragan_email: string; jagoan_email: string; nominal: number; fee: number; net: number; status: string; unique_code?: number; transfer_amount?: number; expires_at?: string; proof_hash?: string }

const CATEGORIES = ['Semua', 'Antre & Titip', 'Teman Aktivitas', 'Bantu Harian', 'Online & Digital', 'Foto & Konten', 'Hewan & Tumbuhan', 'Fisik', 'Desain Grafis']

const SEED_GIGS: Gig[] = [
  { id: 'g1', title: 'Antrein tiket konser di GBK, aku lagi di kantor', category: 'Antre & Titip', budget: 150000, city: 'Jakarta / Senayan', location_type: 'Di lokasi', gig_type: 'Single', spots: 1, filled: 0, deadline: '2026-12-20', description: 'Antre dari jam 8 pagi, tiket sudah dibayar online.', created_at: '2026-12-08' },
  { id: 'g2', title: 'Temenin makan sate di Blok M, traktiran aku', category: 'Teman Aktivitas', budget: 100000, city: 'Jakarta / Blok M', location_type: 'Di lokasi', gig_type: 'Single', spots: 1, filled: 0, deadline: '2026-12-15', description: 'Temenin makan siang, ngobrol santai.', created_at: '2026-12-08' },
  { id: 'g3', title: 'Rapiin feed Instagram jualan batik aku', category: 'Online & Digital', budget: 250000, city: 'Remote', location_type: 'Remote', gig_type: 'Single', spots: 1, filled: 0, deadline: '2026-12-18', description: '9 grid rapi, tone warna batik.', created_at: '2026-12-07' },
  { id: 'g4', title: 'Fotoin outfit buat konten OOTD di Braga', category: 'Foto & Konten', budget: 75000, city: 'Bandung / Braga', location_type: 'Di lokasi', gig_type: 'Single', spots: 1, filled: 0, deadline: '2026-12-14', description: 'Foto OOTD 20 shot, edit ringan.', created_at: '2026-12-07' },
  { id: 'g5', title: 'Bantu cari kucing hilang di sekitar Tembalang', category: 'Hewan & Tumbuhan', budget: 200000, city: 'Semarang / Tembalang', location_type: 'Di lokasi', gig_type: 'Single', spots: 1, filled: 0, deadline: '2026-12-16', description: 'Kucing oren, kalung merah.', created_at: '2026-12-06' },
  { id: 'g6', title: 'Dicari Staff Harian Kitchen — Dapur Nusantara, 10 spot', category: 'Fisik', budget: 75000, city: 'Jakarta', location_type: 'Di lokasi', gig_type: 'Multi Spot', spots: 10, filled: 3, deadline: '2026-12-22', description: 'Staff harian kitchen, shift 8 jam, makan siang ditanggung.', is_business: true, business_name: 'Dapur Nusantara', created_at: '2026-12-08' },
]

export const SEED_WORKERS: Worker[] = [
  { id: 'w1', name: 'Andi', headline: 'Fotografer & videografer acara', skills: ['Fotografi', 'Video Editing'], rate: 150000, rating: 4.9, completed: 42, portfolio: 'Prewedding, event, produk UMKM.' },
  { id: 'w2', name: 'Bima', headline: 'Desainer grafis, logo & feed', skills: ['Desain Grafis', 'Branding'], rate: 120000, rating: 4.8, completed: 35, portfolio: 'Logo, feed Instagram, poster.' },
  { id: 'w3', name: 'Raka', headline: 'Fotografer OOTD & produk', skills: ['Fotografi', 'Foto & Konten'], rate: 100000, rating: 4.9, completed: 51, portfolio: 'OOTD Braga, foto produk, lookbook.' },
  { id: 'w4', name: 'Tia', headline: 'Admin online & input data', skills: ['Online & Digital', 'Admin'], rate: 80000, rating: 4.7, completed: 28, portfolio: 'Input data, kelola marketplace.' },
  { id: 'w5', name: 'Nadia', headline: 'Antre & titip beli, Jabodetabek', skills: ['Antre & Titip', 'Titip Beli'], rate: 75000, rating: 4.8, completed: 63, portfolio: 'Antre tiket, titip oleh-oleh.' },
  { id: 'w6', name: 'Sari', headline: 'Teman aktivitas & pendamping acara', skills: ['Teman Aktivitas', 'Nemenin'], rate: 90000, rating: 4.9, completed: 47, portfolio: 'Pendamping kondangan, teman jalan.' },
  { id: 'w7', name: 'Dodi', headline: 'Tukang serabutan & bantu pindahan', skills: ['Fisik', 'Bantu Harian'], rate: 100000, rating: 4.6, completed: 31, portfolio: 'Pindahan, rakit furnitur, bersih-bersih.' },
]

const rp = (n: number) => 'Rp' + Number(n||0).toLocaleString('id-ID')
const TURNSTILE_SITE_KEY = '0x4AAAAAAGmBQKe8T-hUJadU'
const MIN_PRICE: Record<string, number> = { 'Online & Digital': 25000, 'Antre & Titip': 25000 }

export default function App() {
  const [tab, setTab] = useState('beranda')
  const [gigs, setGigs] = useState<Gig[]>([])
  const [gigsLoading,setGigsLoading]=useState(true)
  const [myGigIds, setMyGigIds] = useState<string[]>([])
  const [workers, setWorkers] = useState<Worker[]>(SEED_WORKERS)
  const [bids, setBids] = useState<Bid[]>([])
  const [messages, setMessages] = useState<ChatMsg[]>([])
  const [balance, setBalance] = useState(0)
  const [userEmail, setUserEmail] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [newPassword,setNewPassword]=useState('')
  const [confirmPassword,setConfirmPassword]=useState('')
  const [passwordMsg,setPasswordMsg]=useState('')
  const [otpCode,setOtpCode]=useState('')
  const [otpSent,setOtpSent]=useState(false)
  const [authMode,setAuthMode]=useState<'login'|'register'>('login')
  const [authMsg, setAuthMsg] = useState('')
  const [captchaToken, setCaptchaToken] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('Semua')
  const [sort, setSort] = useState('Rekomendasi')
  const [gigType, setGigType] = useState('Semua')
  const [locType, setLocType] = useState('Semua')
  const [skillFilter, setSkillFilter] = useState('')
  const [confirmBid, setConfirmBid] = useState<Bid | null>(null)
  const [chatGig, setChatGig] = useState<Gig | null>(null)
  const [chatText, setChatText] = useState('')
  const [withdrawAmount, setWithdrawAmount] = useState('')
  const [withdrawMethod, setWithdrawMethod] = useState('DANA')
  const [withdrawMsg, setWithdrawMsg] = useState('')
  const [newGig, setNewGig] = useState({ title: '', category: 'Online & Digital', budget: '', city: '', location_type: 'Remote' as 'Remote' | 'Di lokasi', gig_type: 'Single' as 'Single' | 'Multi Spot', spots: '1', deadline: '', description: '', is_business: false, business_name: '' })
  const [bidForm, setBidForm] = useState<Record<string, { amount: string; message: string }>>({})
  const [selectedBidId, setSelectedBidId] = useState('')
  const [proofPreview, setProofPreview] = useState('')
  const [proofName, setProofName] = useState('')
  const [manualPayMsg, setManualPayMsg] = useState('')
  const [panggilMsg, setPanggilMsg] = useState('')
  const [proofFile, setProofFile] = useState<File | null>(null)
  const [createdPayment, setCreatedPayment] = useState<Payment | null>(null)
  const [myPayments,setMyPayments]=useState<Payment[]>([])
  const [adminPayments, setAdminPayments] = useState<Payment[]>([])
  const [adminMsg, setAdminMsg] = useState('')
  const [notice, setNotice] = useState('')
  const [profiles, setProfiles] = useState<UserProfile[]>([])
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [adminSearch, setAdminSearch] = useState('')
  const [isAdmin, setIsAdmin] = useState(false)
  const [adminTxs, setAdminTxs] = useState<AdminTx[]>([])
  const [adminStage, setAdminStage] = useState('Semua')
  const [jagoanProfiles,setJagoanProfiles]=useState<JagoanProfile[]>([])
  const [callRequests,setCallRequests]=useState<CallRequest[]>([])
  const [callForm,setCallForm]=useState({worker:'',title:'',budget:'',message:''})
  const [jagoanForm,setJagoanForm]=useState({headline:'',skills:'',rate:'',city:''})
  const [walletData,setWalletData]=useState<any>(null)
  const [withdrawDest,setWithdrawDest]=useState('')
  const [adminWithdrawals,setAdminWithdrawals]=useState<any[]>([])
  const [visibleCount,setVisibleCount]=useState(12)
  const [avatarUrl,setAvatarUrl]=useState('')
  const [readNotifs,setReadNotifs]=useState<string[]>(() => JSON.parse(localStorage.getItem('readNotifs') || '[]'))

  useEffect(()=>{setAvatarUrl(userEmail?localStorage.getItem('avatar:'+userEmail)||'':'')},[userEmail])
  useEffect(()=>{if(tab==='admin'&&isAdmin)loadAdmin()},[tab,isAdmin])
  useEffect(()=>{const t=setInterval(()=>{if(document.visibilityState==='visible'&&userEmail)location.reload()},60000);return()=>clearInterval(t)},[userEmail])
  useEffect(()=>{if(!notice)return;const t=setTimeout(()=>setNotice(''),5000);return()=>clearTimeout(t)},[notice])
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setUserEmail(data.session?.user.email ?? ''))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setUserEmail(s?.user.email ?? ''))
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (tab !== 'akun') return
    const w = window as unknown as { turnstile?: { render: (el: string, opts: Record<string, unknown>) => void; reset: () => void } }
    const render = () => { const el = document.getElementById('turnstile-box'); if (el && w.turnstile && !el.hasChildNodes()) w.turnstile.render('#turnstile-box', { sitekey: TURNSTILE_SITE_KEY, appearance: 'always', callback: (t: string) => setCaptchaToken(t), 'expired-callback': () => setCaptchaToken('') }) }
    render(); const t = setInterval(render, 500); return () => clearInterval(t)
  }, [tab])

  // Load shared data on mount and whenever login state changes (bids/messages
  // are only readable by authenticated users, so re-load after login).
  useEffect(() => {
    if (!supabase) return
    setGigsLoading(true);supabase.from('gigs').select('id,title,category,budget,city,location_type,gig_type,spots,filled,deadline,description,is_business,business_name,created_at').order('created_at', { ascending: false }).then(({ data,error }) => { if (!error) setGigs((data ?? []) as Gig[]); setGigsLoading(false) })
    if (userEmail) supabase.rpc('my_gig_ids').then(({ data }) => { if (data) setMyGigIds(data as string[]) }); else setMyGigIds([])
    supabase.from('worker_profiles').select('*').then(({ data }) => { if (data?.length) setWorkers(data as Worker[]) })
    supabase.from('manual_payments').select('*').order('created_at',{ascending:false}).then(({data})=>{if(data)setMyPayments(data as Payment[])}); supabase.from('bids').select('*').order('created_at', { ascending: true }).then(({ data }) => { if (data) setBids(data as Bid[]) })
    if (userEmail) supabase.rpc('is_admin').then(({ data }) => setIsAdmin(!!data)); else setIsAdmin(false)
    if (userEmail) supabase.rpc('list_user_profiles').then(({ data }) => { if (data) { setProfiles(data as UserProfile[]); const mine = (data as UserProfile[]).find(x => x.email === userEmail); if (mine) { setUsername(mine.username); setDisplayName(mine.display_name ?? '') } } })
    supabase.rpc('list_jagoan_profiles').then(({data})=>data&&setJagoanProfiles(data as JagoanProfile[]));if(userEmail){supabase.rpc('list_jagoan_profiles').then(({data})=>data&&setJagoanProfiles(data as JagoanProfile[]));supabase.rpc('list_call_requests').then(({data})=>data&&setCallRequests(data as CallRequest[]));supabase.rpc('my_wallet').then(({data})=>data&&setWalletData(data[0]))}
    supabase.from('messages').select('*').order('created_at', { ascending: true }).then(({ data }) => { if (data) setMessages(data as ChatMsg[]) })
  }, [userEmail])

  const profileLabel = (email: string) => { if(!email)return '@-'; const p = profiles.find(x => x.email === email); return p ? `@${p.username}` : '@'+email.split('@')[0] }
  const notifications = [...bids.filter(b => myGigIds.includes(b.gig_id)).map(b => ({text:`Penawaran masuk ${rp(b.amount)} dari ${profileLabel(b.bidder)} untuk ${gigs.find(g=>g.id===b.gig_id)?.title ?? ''}`,kind:'offer',action:'Klik untuk lihat penawaran, lalu terima atau abaikan',tab:'beranda' as const,gigId:b.gig_id})), ...bids.filter(b => b.bidder === userEmail && b.status === 'accepted').map(b => ({text:`Penawaran kamu diterima untuk kerjaan ${gigs.find(g => g.id === b.gig_id)?.title ?? ''}`,kind:'accepted',action:'Klik untuk lihat kerjaan, tunggu Juragan bayar ke admin sebelum mulai',tab:'gigsaya' as const,gigId:b.gig_id})), ...messages.filter(m => m.sender !== userEmail).map(m => ({text:`Chat baru ${gigs.find(g=>g.id===m.gig_id)?.title ?? ''} dari ${profileLabel(m.sender)}: ${m.body.slice(0, 60)}`,kind:'chat',action:'Klik untuk balas chat',tab:'chat' as const,gigId:m.gig_id})), ...callRequests.map(c=>({text:`Undangan Panggil ${c.title} · ${c.status} · ${profileLabel(c.client_email)} ke ${profileLabel(c.worker_email)}`,kind:'call',action:'Klik untuk terima atau tolak undangan',tab:'gigsaya' as const,gigId:''}))]
  const myProfile = profiles.find(p => p.email === userEmail)
  const myGigs = gigs.filter(g => myGigIds.includes(g.id) || (!!userEmail && g.poster_email === userEmail))

  const payableBids = bids.filter(b => myGigIds.includes(b.gig_id) && b.status === 'accepted')
  const selectedBid = payableBids.find(b => b.id === selectedBidId) ?? payableBids[0]
  const selectedGig = selectedBid ? gigs.find(g => g.id === selectedBid.gig_id) : undefined
  const filtered = useMemo(() => {
    let list = gigs.filter(g =>
      !g.title.toUpperCase().includes('CONTOH TRANSAKSI ADMIN') &&
      (category === 'Semua' || g.category === category) &&
      (gigType === 'Semua' || g.gig_type === gigType) &&
      (locType === 'Semua' || g.location_type === locType) &&
      (g.title + g.description + g.city).toLowerCase().includes(search.toLowerCase()))
    if (sort === 'Bayaran tertinggi') list = [...list].sort((a, b) => b.budget - a.budget)
    else if (sort === 'Deadline terdekat') list = [...list].sort((a, b) => a.deadline.localeCompare(b.deadline))
    else if (sort === 'Terbaru') list = [...list].sort((a, b) => b.created_at.localeCompare(a.created_at))
    return list
  }, [gigs, search, category, sort, gigType, locType])

  const filteredWorkers = workers.filter(w =>
    (w.name + w.headline + w.skills.join(' ')).toLowerCase().includes(skillFilter.toLowerCase()))

  async function handleAuth(mode: 'login' | 'register') {
    if (!supabase) { setAuthMsg('Supabase belum dikonfigurasi. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di Vercel.'); return }
    if (!email.includes('@')) { setAuthMsg('Isi email yang benar dulu ya.'); return } if (password.length < 8) { setAuthMsg('Password minimal 8 karakter ya.'); return } if (!captchaToken) { setAuthMsg('Centang verifikasi “Verify you are human” dulu, lalu klik lagi ya.'); return }
    setAuthMsg('Memproses, tunggu sebentar ya…')
    try {
      const { data, error } = mode === 'login'
        ? await supabase.auth.signInWithPassword({ email, password, options: { captchaToken } })
        : await supabase.auth.signUp({ email, password, options: { captchaToken } })
      if (error) setAuthMsg(error.message.includes('Invalid login credentials')?'Email ini belum terdaftar atau passwordnya salah. Kalau baru pertama kali, klik Daftar. Kalau sudah daftar, cek email konfirmasi di Spam/Promosi.':'Gagal: '+error.message)
      else if (mode === 'login') { setAuthMsg(''); setNotice('Berhasil masuk. Selamat datang kembali!'); setTab('beranda') }
      else if (data.session) { setAuthMsg(''); setNotice('Akun dibuat dan langsung masuk. Selamat datang!'); setTab('beranda') }
      else {setAuthMsg('Akun dibuat. Cek email kamu buat konfirmasi, abis itu masuk lagi di sini.');setNotice('Akun dibuat. Cek email buat konfirmasi ya.')}
      setCaptchaToken(''); (window as unknown as { turnstile?: { reset: () => void } }).turnstile?.reset()
    } catch (e) {
      setAuthMsg('Gagal, coba lagi ya. ' + (e instanceof Error ? e.message : ''))
    }
  }
  async function logout() {
    await supabase?.auth.signOut()
    setUserEmail(''); setNotice('Sudah keluar. Sampai jumpa!'); setTab('beranda'); setBids([]); setMessages([]); setMyGigIds([]); setBalance(0)
    setPassword(''); setAuthMsg(''); setBidForm({}); setSearch(''); setSkillFilter(''); setPanggilMsg(''); setManualPayMsg(''); setProofPreview(''); setProofName(''); setProofFile(null); setCreatedPayment(null); setAdminPayments([]); setAdminMsg(''); setChatGig(null); setChatText(''); setConfirmBid(null); setSelectedBidId(''); setEmail(''); setCallForm({worker:'',title:'',budget:'',message:''}); setWithdrawAmount(''); setWithdrawDest(''); setWalletData(null); setCallRequests([]); setUsername(''); setDisplayName('')
  }

  async function postGig(e: React.FormEvent) {
    e.preventDefault()
    const budget = Number(newGig.budget)
    const min = MIN_PRICE[newGig.category] ?? 20000
    if(!newGig.title.trim()||!newGig.description.trim()){setNotice('Judul dan deskripsi wajib diisi.');return} if(newGig.deadline && newGig.deadline < new Date().toISOString().slice(0,10)){setNotice('Batas waktu tidak boleh lewat.');return} if (budget < min) { setNotice(`Budget minimal ${rp(min)} untuk kategori ini.`); return }
    const gig: Gig = { id: 'g' + Date.now(), title: newGig.title, category: newGig.category, budget, city: newGig.city || 'Remote', location_type: newGig.location_type, gig_type: newGig.gig_type, spots: Number(newGig.spots) || 1, filled: 0, deadline: newGig.deadline || '2026-12-31', description: newGig.description, is_business: newGig.is_business, business_name: newGig.business_name, poster_email: userEmail, created_at: new Date().toISOString().slice(0, 10) }
    if (supabase) {
      const { error } = await supabase.from('gigs').insert(gig)
      if (error) { alert('Gagal simpan kerjaan: ' + error.message); return }
    }
    setGigs([gig, ...gigs]); setMyGigIds([gig.id, ...myGigIds])
    setTab('beranda')
  }

  async function placeBid(gig: Gig) {
    const f = bidForm[gig.id] || { amount: '', message: '' }
    const amount = Number(f.amount)
    const min = MIN_PRICE[gig.category] ?? 20000
    if (!userEmail) { setNotice('Masuk dulu ya buat mengajukan penawaran.'); setTab('akun'); return } if (!amount || amount < min) { setNotice(`Penawaran minimal ${rp(min)}.`); return }
    if (myGigIds.includes(gig.id)) { setNotice('Nggak bisa mengajukan penawaran di kerjaan sendiri.'); return }
    if (bids.some(b => b.gig_id === gig.id && b.bidder === userEmail)) { setNotice('Kamu sudah mengajukan penawaran di kerjaan ini.'); return }
    const bid: Bid = { id: 'b' + Date.now(), gig_id: gig.id, bidder: userEmail, amount, message: f.message, status: 'pending' }
    if (supabase) {
      const { error } = await supabase.from('bids').insert(bid)
      if (error) { alert('Gagal simpan penawaran: ' + error.message); return }
    }
    setBids([...bids, bid])
    setNotice('Penawaran terkirim.')
  }

  async function acceptBid(bid: Bid) {
    if (!myGigIds.includes(bid.gig_id)) { alert('Cuma Juragan pemilik kerjaan yang bisa terima penawaran.'); return }
    if (supabase) {
      const { error } = await supabase.rpc('accept_bid', { p_bid_id: bid.id })
      if (error) { alert('Gagal terima penawaran: ' + error.message); return }
    }
    setBids(bids.map(b => b.id === bid.id ? { ...b, status: 'accepted' } : b))
    setConfirmBid(null)
    alert('Penawaran diterima. Lanjut ke tab Bayar, admin kirim QRIS dan cek dana masuk sebelum Jagoan mulai kerja.')
    setSelectedBidId(bid.id); setTab('bayar')
  }

  async function sendChat() {
    if (!chatGig || !chatText.trim()) return
    if (!userEmail) { alert('Masuk dulu ya buat chat.'); setTab('akun'); return }
    if (!myGigIds.includes(chatGig.id) && !bids.some(b => b.gig_id === chatGig.id && b.bidder === userEmail)) { setNotice('Chat cuma buat Juragan pemilik kerjaan dan Jagoan yang sudah mengajukan penawaran.'); return }
    const m: ChatMsg = { id: 'm' + Date.now(), gig_id: chatGig.id, sender: userEmail, body: chatText, created_at: new Date().toISOString() }
    if (supabase) {
      const { error } = await supabase.from('messages').insert(m)
      if (error) { alert('Gagal kirim chat: ' + error.message); return }
    }
    setMessages([...messages, m]); setChatText('')
  }

  function onProofChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) { setProofPreview(''); setProofName(''); setProofFile(null); return }
    if (file.size > 5*1024*1024) { alert('Bukti maksimal 5 MB.'); return }
    setProofFile(file); setProofName(file.name)
    const reader = new FileReader()
    reader.onload = () => setProofPreview(typeof reader.result === 'string' ? reader.result : '')
    reader.readAsDataURL(file)
  }

  async function proofHash() {
    if (!proofFile) return null
    const buf = await crypto.subtle.digest('SHA-256', await proofFile.arrayBuffer())
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('')
  }
  async function submitManualPayment(e: React.FormEvent) {
    e.preventDefault()
    if (!userEmail) { setManualPayMsg('Masuk dulu ya sebagai Juragan.'); return }
    if (!selectedBid || !selectedGig) { setManualPayMsg('Belum ada penawaran diterima.'); return }
    const nominal = selectedBid.amount; const fee = Math.round(nominal * FEE); const net = nominal - fee
    if (supabase) {
      const hash = await proofHash(); let proofPath: string | null = null; if(proofFile){proofPath=`${userEmail}/${Date.now()}-${proofFile.name}`; const up=await supabase.storage.from('payment-proofs').upload(proofPath,proofFile); if(up.error){setManualPayMsg('Gagal upload bukti: '+up.error.message);return}}
      const { data, error } = await supabase.from('manual_payments').insert({ id: 'mp' + Date.now(), gig_id: selectedGig.id, bid_id: selectedBid.id, juragan_email: userEmail, jagoan_email: selectedBid.bidder, nominal, fee, net, status: 'pending_admin', proof_hash: hash, proof_path: proofPath }).select().single()
      if (error) { setManualPayMsg('Gagal simpan konfirmasi: ' + error.message); return }
      setCreatedPayment(data as Payment)
      setManualPayMsg(`Instruksi bayar dibuat. Transfer tepat ${rp((data as Payment).transfer_amount ?? nominal)} (sudah termasuk kode unik ${(data as Payment).unique_code}) sebelum ${(data as Payment).expires_at ? new Date((data as Payment).expires_at as string).toLocaleString('id-ID') : '2 jam'}. Admin cek mutasi sesuai nominal unik itu. Jagoan mulai kerja hanya setelah status Dana Masuk.`)
      return
    }
    setManualPayMsg('Mode demo, pembayaran tidak tercatat.')
  }
  async function saveJagoan(){if(Number(jagoanForm.rate)<20000){setNotice('Isi Tarif minimal Rp20.000 ya.');return}if(!supabase)return;const {error}=await supabase.rpc('upsert_jagoan_profile',{p_headline:jagoanForm.headline,p_skills:jagoanForm.skills,p_rate:Number(jagoanForm.rate),p_city:jagoanForm.city});setNotice(error?'Gagal simpan profil Jagoan. Cek tarif dan isian ya.':'Profil Jagoan tersimpan dan muncul di Panggil.')}
  async function sendCall(){if(!supabase)return;const {error}=await supabase.rpc('create_call_request',{p_worker:callForm.worker,p_title:callForm.title,p_budget:Number(callForm.budget),p_message:callForm.message});if(error)setPanggilMsg('Gagal panggil: '+error.message);else{setPanggilMsg('Undangan terkirim. Tunggu Jagoan menerima.');setCallForm({worker:'',title:'',budget:'',message:''})}}
  async function updateCall(id:string,status:string){if(!supabase)return;const {error}=await supabase.rpc('update_call_request',{p_id:id,p_status:status});if(error)setNotice(error.message);else setCallRequests(callRequests.map(c=>c.id===id?{...c,status}:c))}
  async function loadAdmin() {
    if (!supabase) return
    const { data, error } = await supabase.rpc('admin_list_payments')
    if (error) { setAdminMsg('Dashboard ini khusus admin. ' + error.message); setAdminPayments([]); return }
    setAdminPayments((data ?? []) as Payment[]); const tx = await supabase.rpc('admin_list_transactions'); if (tx.data) setAdminTxs(tx.data as AdminTx[]); const wd=await supabase.rpc('admin_withdrawal_balance_check'); if(wd.data)setAdminWithdrawals(wd.data); else {const wd2=await supabase.rpc('admin_list_withdrawals'); if(wd2.data)setAdminWithdrawals(wd2.data)} setAdminMsg('')
  }
  async function setPaymentStatus(id: string, status: string) {
    if (!supabase) return
    const { error } = await supabase.rpc('admin_set_payment_status', { p_payment_id: id, p_status: status })
    if (error) { setAdminMsg('Gagal ubah status: ' + error.message); return }
    loadAdmin()
  }

  async function saveProfile() {
    if (!supabase) return
    const { data, error } = await supabase.rpc('upsert_my_profile', { p_username: username, p_display_name: displayName })
    if (error) { setNotice('Gagal simpan profil: ' + error.message); return }
    const p = (data as UserProfile[])[0]; setProfiles([...profiles.filter(x => x.email !== p.email), p]); setNotice(`Profil tersimpan: @${p.username} · 19K-${String(p.user_no).padStart(6, '0')}`); setTab('beranda')
  }
  async function withdraw(){if(Number(withdrawAmount)>500000){setWithdrawMsg('Tarik di atas Rp500.000 wajib verifikasi KTP + selfie ke admin dulu ya.');return}if(!supabase)return;const {error}=await supabase.rpc('request_withdrawal',{p_amount:Number(withdrawAmount),p_method:withdrawMethod,p_destination:withdrawDest});setWithdrawMsg(error?'Gagal tarik dana: '+error.message:'Pengajuan tarik dana terkirim, admin transfer manual.');const {data}=await supabase.rpc('my_wallet');if(data)setWalletData(data[0])}

  const loginGate = (
    <section className="card"><h2>Masuk dulu ya</h2>
      <p className="muted">Kamu harus masuk dulu buat buka halaman ini.</p>
      <button onClick={() => setTab('akun')}>Masuk / Daftar</button>
    </section>
  )

  return (
    <div className="app">
      <header>
        <button type="button" className="logo logo-button" onClick={() => setTab('beranda')} aria-label="Ke Beranda">
          <img className="logo-img" src="/logo.png" alt="19JutaKerja" />
          <span><small>19 Juta Lapangan Kerja di Sini</small></span>
        </button>
        <div className="header-user">{userEmail && <><span className="user-chip">{avatarUrl?<img className="user-avatar" src={avatarUrl} alt="Foto profil"/>:<span className="user-avatar">{(myProfile?.username||userEmail)[0].toUpperCase()}</span>}@{myProfile?.username||userEmail.split('@')[0]}</span><button className="header-action" onClick={() => setTab('akun')}>Akun</button><button className="header-action" onClick={() => setTab('notif')}>Notifikasi{notifications.filter(n=>!readNotifs.includes(n.text)).length?` (${notifications.filter(n=>!readNotifs.includes(n.text)).length})`:''}</button><button className="logout-action" onClick={logout}>Keluar</button></>}{!userEmail && <button onClick={() => setTab('akun')}>Masuk / Daftar</button>}</div>
      </header>
      {notice && <div className="notice" role="status">{notice} <button className="notice-close" onClick={() => setNotice('')}>Tutup</button></div>}
      {tab === 'beranda' && (
        <section>
          <div className="card"><h2>Beranda</h2><p className="guide">👉 Langkahnya: 1) pilih kerjaan, 2) isi penawaran, 3) tunggu diterima, 4) chat. Jangan mulai kerja sebelum admin bilang dana masuk.</p><p className="muted">Aman &amp; nyaman buat explore dulu. Cari kerjaan, ajukan penawaran, chat, dan dana ditahan sampai kerja selesai.</p>
            <div className="toolbar">
              <input aria-label="Cari kerjaan" placeholder="Cari kerjaan / kota" value={search} onChange={e => setSearch(e.target.value)} />
              <select aria-label="category" value={category} onChange={e => setCategory(e.target.value)}>{CATEGORIES.map(c => <option key={c} value={c}>{c==='Semua'?'Semua kategori':c}</option>)}</select>
              <select aria-label="sort" value={sort} onChange={e => setSort(e.target.value)}>{['Rekomendasi', 'Terbaru', 'Bayaran tertinggi', 'Deadline terdekat'].map(s => <option key={s}>{s}</option>)}</select>
              <select aria-label="gigType" value={gigType} onChange={e => setGigType(e.target.value)}>{['Semua', 'Single', 'Multi Spot'].map(s => <option key={s} value={s}>{s==='Semua'?'Semua tipe':s}</option>)}</select>
              <select aria-label="locType" value={locType} onChange={e => setLocType(e.target.value)}>{['Semua', 'Remote', 'Di lokasi'].map(s => <option key={s} value={s}>{s==='Semua'?'Semua lokasi':s}</option>)}</select>
            </div>
          </div>
          {gigsLoading ? <p className="guide">Memuat kerjaan…</p> : filtered.length===0 ? <p className="muted">Belum ada kerjaan yang cocok. Coba kata lain.</p> : null}<div className="grid">{filtered.slice(0,visibleCount).map(g => (
            <article className="gig" key={g.id}>
              <h3>{g.title}</h3>
              <p><span className="badge">{g.category}</span><span className="badge">{g.gig_type}</span><span className="badge">{g.location_type}</span>{g.is_business && <span className="badge business">Bisnis belum terverifikasi{g.business_name ? ` · ${g.business_name}` : ''}</span>}</p>
              <p className="price">{rp(g.budget)} <span className="muted">/ orang</span></p>
              <p className="muted">{g.city} · Batas waktu {g.deadline}{g.gig_type === 'Multi Spot' ? ` · Spot terisi ${g.filled}/${g.spots}` : ''}</p>
              <p>{g.description}</p>
              {myGigIds.includes(g.id) ? <p className="guide">Kerjaan kamu. Lihat penawaran masuk di bawah, lalu terima yang cocok.</p> : bids.some(b=>b.gig_id===g.id&&b.bidder===userEmail) ? <p className="guide">Penawaran kamu sudah terkirim. Tunggu Juragan menerima.</p> : <><input placeholder="Penawaran kamu (Rp)" type="number" value={bidForm[g.id]?.amount ?? ''} onChange={e => setBidForm({ ...bidForm, [g.id]: { amount: e.target.value, message: bidForm[g.id]?.message ?? '' } })} /><input placeholder="Pesan ke Juragan" value={bidForm[g.id]?.message ?? ''} onChange={e => setBidForm({ ...bidForm, [g.id]: { amount: bidForm[g.id]?.amount ?? '', message: e.target.value } })} /><div className="row-actions"><button onClick={() => placeBid(g)}>Ajukan Penawaran</button><button className="secondary" onClick={() => { if(!userEmail){setNotice('Masuk dulu ya buat chat.');setTab('akun')}else{setChatGig(g);setTab('chat')} }}>Chat</button></div></>}
              {bids.filter(b => b.gig_id === g.id).map(b => (
                <div key={b.id} className="fee-box"><b>{profileLabel(b.bidder)}</b> menawar {rp(b.amount)} — {b.message} {b.status === 'accepted' ? <span className="badge">Diterima</span> : null}
                  {myGigIds.includes(g.id) && b.status !== 'accepted' && <><br /><button className="yellow" onClick={() => setConfirmBid(b)}>Terima penawaran ini</button></>}</div>
              ))}
            </article>))}
          </div>
          {confirmBid && (
            <div className="card fee-box"><h3>Konfirmasi terima penawaran</h3>
              <p>Penawaran: {rp(confirmBid.amount)} · Fee platform 15%: {rp(Math.round(confirmBid.amount * FEE))} · Pekerja menerima: {rp(confirmBid.amount - Math.round(confirmBid.amount * FEE))}</p>
              <button onClick={() => acceptBid(confirmBid)}>Ya, pilih &amp; tahan dana</button>{' '}
              <button className="secondary" onClick={() => setConfirmBid(null)}>Batal</button>
            </div>
          )}
          {filtered.length>visibleCount && <button className="secondary" onClick={()=>setVisibleCount(visibleCount+12)}>Muat 12 kerjaan lagi</button>}
          {filtered.length === 0 && <p className="muted">Tidak ada kerjaan yang cocok.</p>}
        </section>
      )}

      {tab === 'pasang' && (!userEmail ? loginGate : (
        <section className="card"><h2>Pasang Kerjaan</h2><p className="guide">👉 Isi judul, budget, batas waktu, dan deskripsi jelas. Setelah dipasang, tunggu penawaran masuk di Notifikasi.</p>
          <form onSubmit={postGig}>
            <label>Judul kerjaan</label><input required value={newGig.title} onChange={e => setNewGig({ ...newGig, title: e.target.value })} />
            <label>Kategori</label><select value={newGig.category} onChange={e => setNewGig({ ...newGig, category: e.target.value })}>{CATEGORIES.slice(1).map(c => <option key={c}>{c}</option>)}</select>
            <label>Budget per orang (Rp)</label><input required type="number" value={newGig.budget} onChange={e => setNewGig({ ...newGig, budget: e.target.value })} />
            <label>Kota / lokasi</label><input value={newGig.city} onChange={e => setNewGig({ ...newGig, city: e.target.value })} placeholder="Jakarta / Remote" />
            <label>Lokasi</label><select value={newGig.location_type} onChange={e => setNewGig({ ...newGig, location_type: e.target.value as never })}><option>Remote</option><option>Di lokasi</option></select>
            <label>Jenis kerjaan</label><select value={newGig.gig_type} onChange={e => setNewGig({ ...newGig, gig_type: e.target.value as never })}><option>Single</option><option>Multi Spot</option></select>
            {newGig.gig_type === 'Multi Spot' && <><label>Jumlah spot (2–50)</label><input type="number" min={2} max={50} value={newGig.spots} onChange={e => setNewGig({ ...newGig, spots: e.target.value })} /></>}
            <label>Batas waktu</label><input type="date" value={newGig.deadline} onChange={e => setNewGig({ ...newGig, deadline: e.target.value })} />
            <label>Kerjaan bisnis?</label><select value={newGig.is_business ? 'Ya' : 'Tidak'} onChange={e => setNewGig({ ...newGig, is_business: e.target.value === 'Ya' })}><option>Tidak</option><option>Ya</option></select>
            {newGig.is_business && <><label>Nama bisnis</label><input value={newGig.business_name} onChange={e => setNewGig({ ...newGig, business_name: e.target.value })} /></>}
            <label>Deskripsi</label><textarea rows={3} value={newGig.description} onChange={e => setNewGig({ ...newGig, description: e.target.value })} />
            <button type="submit">Pasang Kerjaan</button>
          </form>
        </section>
      ))}

      {tab === 'panggil' && (
        <section>
          <div className="card"><h2>Panggil Jagoan</h2><p className="guide">👉 Pilih Jagoan, klik Panggil, isi kebutuhan dan budget. Tunggu dia terima undangan sebelum lanjut bayar.</p><p className="muted">Profil asli pengguna. Mau muncul di sini? Isi Profil Jagoan di Akun Saya.</p>
            <input placeholder="Cari skill, misal Fotografi" value={skillFilter} onChange={e => setSkillFilter(e.target.value)} /><h3>Rekomendasi skill</h3><div className="toolbar">{['Fotografi','Video Editing','Desain','Antri','Titip Beli','Nemenin','Programming','Creative'].map(x=><button key={x} className="secondary" onClick={()=>setSkillFilter(x)}>{x}</button>)}</div>{jagoanProfiles.length===0&&<p className="guide">Belum ada Jagoan yang isi profil. Rekomendasi skill di atas bisa diklik untuk cari, atau pasang kerjaan di menu Pasang biar Jagoan datang sendiri.</p>}
            {panggilMsg && <p className="manual-success">{panggilMsg}{!userEmail && <> <button className="secondary" onClick={() => setTab('akun')}>Masuk / Daftar</button></>}</p>}</div>
          {callForm.worker && <div className="card"><h3>Panggil {profileLabel(callForm.worker)}</h3><label>Judul kerjaan</label><input value={callForm.title} onChange={e=>setCallForm({...callForm,title:e.target.value})}/><label>Budget (Rp)</label><input type="number" value={callForm.budget} onChange={e=>setCallForm({...callForm,budget:e.target.value})}/><label>Pesan</label><textarea value={callForm.message} onChange={e=>setCallForm({...callForm,message:e.target.value})}/><button onClick={sendCall}>Kirim Undangan</button></div>}
          <h3>Jagoan asli</h3><p className="muted">Profil asli yang sudah disimpan pengguna dan bisa dipanggil.</p><div className="grid">{jagoanProfiles.filter(w=>(w.skills+w.headline).toLowerCase().includes(skillFilter.toLowerCase())).map(w=><article className="gig" key={w.email}><div className="worker"><div className="avatar">{profileLabel(w.email).replace("@","")[0]?.toUpperCase()}</div><h3>{profileLabel(w.email)} <span className="badge">Jagoan asli</span></h3></div><p>{w.headline}</p><p><span className="badge">{w.skills}</span></p><p className="price">{rp(w.rate)} / kerjaan</p><p className="muted">{w.city}</p><button disabled={w.email===userEmail} onClick={()=>userEmail?setCallForm({...callForm,worker:w.email,budget:String(w.rate)}):setTab('akun')}>{w.email===userEmail?"Ini profil kamu":"Panggil"}</button></article>)}</div>{jagoanProfiles.length===0&&<p className="guide">Belum ada Jagoan asli. Isi Profil Jagoan di Akun Saya, nanti langsung muncul di sini.</p>}<h3>Contoh testing</h3><p className="muted">Di bawah ini cuma contoh tampilan, belum bisa dipanggil.</p><div className="grid">{[['Andi','Fotografi',150000,'Jakarta'],['Bima','Video Editing',200000,'Bandung'],['Tia','Desain',175000,'Surabaya'],['Raka','Antri',50000,'Jakarta'],['Nadia','Titip Beli',60000,'Depok'],['Sari','Nemenin',100000,'Bogor'],['Dodi','Programming',300000,'Remote'],['Maya','Creative',125000,'Tangerang']].filter(x=>!skillFilter||String(x[1]).toLowerCase().includes(skillFilter.toLowerCase())).map(x=><article className="gig" key={String(x[0])}><div className="worker"><div className="avatar">{String(x[0])[0]}</div><h3>{x[0]} <span className="badge business">Contoh testing</span></h3></div><p><span className="badge">{x[1]}</span></p><p className="price">{rp(Number(x[2]))} / kerjaan</p><p className="muted">{x[3]}</p><button className="secondary" onClick={()=>setNotice('Ini contoh testing, belum bisa dipanggil.')}>Panggil</button></article>)}</div><div className="grid">{[...new Set(bids.map(b=>gigs.find(g=>g.id===b.gig_id)?.category).filter(Boolean))].filter(c=>!skillFilter||String(c).toLowerCase().includes(skillFilter.toLowerCase())||skillFilter==='Fotografi'&&c==='Fotografi').map(c=><article className="gig" key={String(c)}><h3>{c}</h3>{[...new Set(bids.filter(b=>gigs.find(g=>g.id===b.gig_id)?.category===c).map(b=>b.bidder))].map(email=><p key={email}><b>{profileLabel(email)}</b> · pernah menawar kerjaan {c} <button className="secondary" disabled={email===userEmail} onClick={()=>userEmail?setCallForm({...callForm,worker:email,title:String(c)}):setTab('akun')}>Panggil</button></p>)}</article>)}</div>
        </section>
      )}

      {tab === 'chat' && (
        <section className="card"><h2>Chat</h2>{!userEmail ? <><p className="guide">Masuk dulu ya buat chat.</p><button onClick={()=>setTab('akun')}>Masuk / Daftar</button></> : <><p className="guide">👉 Klik nama kerjaan di bawah untuk membuka chatnya.</p>
          {gigs.filter(g=>myGigIds.includes(g.id)||bids.some(b=>b.gig_id===g.id&&b.bidder===userEmail)).length===0 ? <><p className="muted">Belum ada chat. Chat muncul setelah kamu pasang kerjaan atau mengajukan penawaran.</p><button onClick={()=>setTab('beranda')}>Lihat Kerjaan di Beranda</button></> : <div className="grid">{gigs.filter(g=>myGigIds.includes(g.id)||bids.some(b=>b.gig_id===g.id&&b.bidder===userEmail)).map(g=><button key={g.id} className={chatGig?.id===g.id?'':'secondary'} onClick={()=>setChatGig(g)}>💬 {g.title}<br/><small>{messages.filter(m=>m.gig_id===g.id).length} pesan · Klik untuk Buka Chat ›</small></button>)}</div>}
          {chatGig && userEmail && <><h3>{chatGig.title}</h3>{messages.filter(m=>m.gig_id===chatGig.id).length===0&&<p className="muted">Belum ada pesan. Tulis pesan pertama di bawah.</p>}{messages.filter(m=>m.gig_id===chatGig.id).map(m=><div className="chat-msg" key={m.id}><b>{profileLabel(m.sender)}:</b> {m.body}</div>)}<input placeholder="Tulis pesan…" value={chatText} onChange={e=>setChatText(e.target.value)} /><button disabled={!chatText.trim()} onClick={sendChat}>Kirim Pesan</button></>}</>}
        </section>
      )}

      {tab === 'gigsaya' && (!userEmail ? loginGate : (
        <section className="card"><h2>Kerjaan Saya</h2>
          <h3>1. Kerjaan yang Kamu Pasang</h3>{myGigs.length===0?<><p className="muted">Belum ada.</p><button onClick={()=>setTab('pasang')}>Pasang Kerjaan</button></>:myGigs.map(g=><div key={g.id} className="gig"><h3>{g.title}</h3><p className="price">{rp(g.budget)}</p><p className="muted">{bids.filter(b=>b.gig_id===g.id).length} penawaran masuk</p></div>)}
          <h3>2. Penawaran yang Kamu Kirim</h3>{gigs.filter(g=>bids.some(b=>b.gig_id===g.id&&b.bidder===userEmail)).length===0?<p className="muted">Belum ada.</p>:gigs.filter(g=>bids.some(b=>b.gig_id===g.id&&b.bidder===userEmail)).map(g=><div key={g.id} className="gig"><h3>{g.title}</h3><p><span className="badge">{bids.find(b=>b.gig_id===g.id&&b.bidder===userEmail)?.status==='accepted'?'Diterima — tunggu Juragan bayar':'Menunggu Juragan menerima'}</span></p></div>)}
        </section>
      ))}

      {tab === 'gigsaya' && callRequests.length>0 && <section className="card"><h2>Undangan Panggil</h2>{callRequests.map(c=><div key={c.id} className="gig"><h3>{c.title} · {rp(c.budget)} · {c.status}</h3><p className="muted">Dari {profileLabel(c.client_email)} ke {profileLabel(c.worker_email)} — {c.message}</p>{c.worker_email===userEmail&&c.status==='pending'&&<><button onClick={()=>updateCall(c.id,'accepted')}>Terima</button>{' '}<button className="secondary" onClick={()=>updateCall(c.id,'rejected')}>Tolak</button></>}</div>)}</section>}
      {tab === 'wallet' && (!userEmail ? loginGate : (
        <section className="card"><h2>Wallet Payout</h2><p className="guide">👉 Saldo ini dari kerjaan selesai. Kalau saldo cukup, isi nominal dan tujuan, lalu klik Tarik Dana. Admin transfer manual.</p>
          <p>Saldo: <b className="price">{rp(Number(walletData?.balance ?? 0))}</b></p>
          <p className="muted">Saldo bertambah saat penawaran diterima dan kerjaan selesai (pekerja menerima 85% setelah fee 15%). Tarik dana minimal Rp25.000, fee Rp2.500. Sampai Rp500.000 tanpa KTP. Di atas Rp500.000 wajib KTP + selfie ke admin. Di atas Rp5.000.000 admin cek manual dulu.</p>
          <p className="muted">Saldo berasal dari kerjaan selesai. Tarik dana ditransfer manual oleh admin.</p>
          <h3>Tarik Dana</h3>
          <label>Jumlah (Rp)</label><input type="number" value={withdrawAmount} onChange={e => setWithdrawAmount(e.target.value)} />
          <label>Nomor / rekening tujuan</label><input value={withdrawDest} onChange={e=>setWithdrawDest(e.target.value)}/><label>Metode</label><select value={withdrawMethod} onChange={e => setWithdrawMethod(e.target.value)}>{['DANA', 'GoPay', 'OVO', 'Bank'].map(m => <option key={m}>{m}</option>)}</select>
          <button onClick={withdraw}>Tarik Dana</button>
          {withdrawMsg && <p>{withdrawMsg}</p>}<h3>Riwayat Saldo</h3>{!(walletData?.ledger?.length)&&<p className="muted">Belum ada mutasi saldo.</p>}{(walletData?.ledger ?? []).map((x:any,i:number)=><p key={i}>{x.reason}: {rp(x.amount)}</p>)}<h3>Riwayat Tarik Dana</h3>{!(walletData?.withdrawals?.length)&&<p className="muted">Belum ada tarik dana.</p>}{(walletData?.withdrawals ?? []).map((x:any,i:number)=><p key={i}>{rp(x.amount)} via {x.method} · {x.status}</p>)}
        </section>
      ))}

      {tab === 'bayar' && (
        <section className="card manual-pay">
          <h2>Bayar Manual</h2><p className="guide">👉 Pilih penawaran yang sudah diterima, transfer nominal unik ke QRIS admin, upload bukti, lalu tunggu admin konfirmasi dana masuk.</p>
          <p>Pembayaran masih manual lewat admin selama testing, bukan otomatis dari website. Jangan transfer sebelum sepakat harga dan dapat kode QRIS dari admin ya.</p>
          <details><summary><b>Lihat 6 langkah pembayaran</b></summary><ol className="manual-steps">
            <li>Juragan &amp; Jagoan sepakat harga di chat.</li>
            <li>Admin kirim kode QRIS admin lewat chat (QRIS tidak dipajang publik).</li>
            <li>Juragan scan QRIS dan bayar tepat nominal unik dari instruksi bayar.</li>
            <li>Upload screenshot bukti bayar di sini di halaman ini.</li>
            <li>Admin cek uang masuk dan konfirmasi dana ditahan, Jagoan mulai kerja.</li>
            <li>Selesai, admin transfer 85% ke Jagoan, 15% fee platform.</li>
          </ol></details>
          {myPayments.length>0&&<div><h3>Status Pembayaran Kamu</h3>{myPayments.map(p=><div key={p.id} className="fee-box"><b>{rp(p.transfer_amount??p.nominal)}</b> · {p.status==='pending_admin_confirmation'||p.status==='pending_admin'?'⏳ Menunggu admin cek dana':p.status==='funds_held'?'✅ Dana masuk, Jagoan boleh mulai':p.status==='completed'?'🎉 Kerjaan selesai':p.status==='payout_done'?'💸 Payout terkirim':p.status}<br/><small>Berlaku sampai {p.expires_at?new Date(p.expires_at).toLocaleString('id-ID'):'-'} · Bukti {p.proof_hash?'sudah upload':'belum upload'}</small><br/><button type="button" className="secondary" onClick={()=>{navigator.clipboard?.writeText(String(p.transfer_amount??p.nominal));setNotice('Nominal unik disalin.')}}>Salin Nominal Unik</button></div>)}</div>}
          {!userEmail ? <><p className="muted">Masuk dulu sebagai Juragan buat bayar kerjaan kamu.</p><button onClick={() => setTab('akun')}>Masuk / Daftar</button></> : payableBids.length === 0 ? <p className="muted">Belum ada penawaran diterima di kerjaan kamu. Terima penawaran dulu di Beranda, pembayaran manual cuma bisa dipilih dari penawaran asli yang diterima, nggak bisa isi nama/nominal manual.</p> : (
          <form onSubmit={submitManualPayment}>
            <label>Pilih penawaran yang mau dibayar</label>
            <select value={selectedBid?.id ?? ''} onChange={e => setSelectedBidId(e.target.value)}>
              {payableBids.map(b => { const g = gigs.find(x => x.id === b.gig_id); return <option key={b.id} value={b.id}>{g?.title} — {profileLabel(b.bidder)} — {rp(b.amount)}</option> })}
            </select>
            <label>Juragan (otomatis dari akun kamu)</label>
            <input readOnly value={userEmail} />
            <label>Jagoan (otomatis dari penawaran)</label>
            <input readOnly value={selectedBid ? profileLabel(selectedBid.bidder) : ''} />
            <label>Judul kerjaan (otomatis)</label>
            <input readOnly value={selectedGig?.title ?? ''} />
            <label>Nominal kerjaan (otomatis dari penawaran)</label>
            <input readOnly type="number" value={selectedBid?.amount ?? ''} />
            {selectedBid && (
              <div className="fee-box">
                <p>Nominal kerjaan: <b>{rp(selectedBid.amount)}</b></p>
                <p>Fee platform 15%: {rp(Math.round(selectedBid.amount * FEE))}</p>
                <p>Jagoan terima 85%: <b className="price">{rp(selectedBid.amount - Math.round(selectedBid.amount * FEE))}</b></p>
              </div>
            )}
            <label>Upload screenshot bukti bayar di sini</label>
            <input type="file" accept="image/*" onChange={onProofChange} />
            {proofName && <p className="muted">Bukti: {proofName}</p>}
            {proofPreview && <img className="proof-preview" src={proofPreview} alt="Preview bukti bayar" />}
            <button type="submit">Kirim Screenshot ke Admin</button>
          </form>)}
          {manualPayMsg && <p className="manual-success">{manualPayMsg}</p>}
          <p className="muted">Sidik jari bukti bayar dicatat server supaya bukti yang sama nggak bisa dipakai dua kali. Tetap kirim bukti aslinya ke admin lewat chat, admin cek mutasi resmi sesuai nominal unik.</p>
        </section>
      )}

      {tab === 'notif' && (
        <section className="card"><h2>Notifikasi</h2><p className="guide">👉 Klik notifikasi untuk langsung ke tempat yang harus ditindaklanjuti. Warna hijau penawaran, kuning diterima, biru chat, ungu Panggil.</p>{notifications.length ? <><button className="secondary" onClick={()=>{const all=notifications.map(n=>n.text);setReadNotifs(all);localStorage.setItem('readNotifs',JSON.stringify(all))}}>Tandai Semua Dibaca</button>{notifications.map((n, i) => <button key={i} className={`notif-item notif-${n.kind} ${readNotifs.includes(n.text)?'read':'unread'}`} onClick={()=>{const r=[...new Set([...readNotifs,n.text])];setReadNotifs(r);localStorage.setItem('readNotifs',JSON.stringify(r));const g=gigs.find(x=>x.id===n.gigId);if(g){setChatGig(g);setSearch(g.title)}setNotice(n.action);setTab(n.tab);window.scrollTo({top:0,behavior:'smooth'})}}><span className="notif-dot"/>{readNotifs.includes(n.text)?'':'Baru · '}<span><b>{n.text}</b><br/><small>{n.action}</small></span><span className="notif-arrow">›</span></button>)}</> : <p className="muted">Belum ada notifikasi.</p>}</section>
      )}
      {tab === 'admin' && isAdmin && (
        <section className="card"><h2>Dashboard Admin</h2><p className="guide">👉 Data muncul otomatis. Cek bukti dan nominal unik, lalu ubah status sesuai tahap: Dana Masuk, Selesai, Payout.</p>
          <p className="muted">Khusus akun admin. Cocokkan nominal unik dengan mutasi resmi, bukan screenshot.</p>
          <input placeholder="Cari username, ID, email, nominal" value={adminSearch} onChange={e => setAdminSearch(e.target.value)} /><button className="secondary" onClick={loadAdmin}>Refresh</button>
          {adminMsg && <p>{adminMsg}</p>}
          <h3>Alur Transaksi</h3>
          <div className="toolbar">{['Semua','Penawaran','Deal','Menunggu Bayar','Dana Masuk','Selesai','Payout'].map(stage => <button key={stage} className={adminStage === stage ? '' : 'secondary'} onClick={() => setAdminStage(stage)}>{stage}</button>)}</div>
          {adminTxs.filter(t => adminStage === 'Semua' || (adminStage === 'Penawaran' && t.bid_status === 'pending') || (adminStage === 'Deal' && t.bid_status === 'accepted' && !t.payment_status) || (adminStage === 'Menunggu Bayar' && t.payment_status === 'pending_admin') || (adminStage === 'Dana Masuk' && t.payment_status === 'funds_held') || (adminStage === 'Selesai' && t.payment_status === 'completed') || (adminStage === 'Payout' && t.payment_status === 'payout_done')).map(t => <div key={t.bid_id} className="gig"><h3>{t.title}</h3><p className="muted">Juragan {profileLabel(t.juragan_email)} · Jagoan {profileLabel(t.jagoan_email)} · {rp(t.amount)} · Penawaran {t.bid_status} · Bayar {t.payment_status ?? 'belum'} · {new Date(t.created_at).toLocaleString('id-ID')}</p></div>)}
          <h3>Tarik Dana</h3><p className="muted">Saldo di bawah ini saldo asli dari server, bukan dari layar pengguna. Jangan transfer kalau ada peringatan merah.</p>{adminWithdrawals.map((w:any)=><div key={w.id} className="gig"><p>{profileLabel(w.email)} · {rp(w.amount)} via {w.method} ke {w.destination} · {w.status}</p>{w.balance_ok!==undefined&&<><div className="detail-list"><p><b>Saldo server sekarang</b><span>{rp(Number(w.current_balance??0))}</span></p><p><b>Saldo sebelum pengajuan ini</b><span>{rp(Number(w.balance_before??0))}</span></p><p><b>Total penghasilan</b><span>{rp(Number(w.total_earned??0))}</span></p><p><b>Sudah pernah ditarik</b><span>{rp(Number(w.total_withdrawn??0))}</span></p><p><b>Pengajuan pending</b><span>{rp(Number(w.pending_total??0))}</span></p><p><b>Cek saldo</b><span>{w.balance_ok?'✅ Cocok':'⛔ Bermasalah'}</span></p></div>{!w.balance_ok&&<p style={{background:'#fdecec',border:'2px solid #d33',borderRadius:12,padding:'10px 12px',fontWeight:700}}>⚠️ {w.warning}</p>}</>}{w.status==='pending'&&<><button disabled={w.balance_ok===false} onClick={async()=>{await supabase?.rpc('admin_set_withdrawal',{p_id:w.id,p_status:'done'});loadAdmin()}}>Sudah Ditransfer</button>{' '}<button className="secondary" onClick={async()=>{await supabase?.rpc('admin_set_withdrawal',{p_id:w.id,p_status:'rejected'});loadAdmin()}}>Tolak & Refund Saldo</button></>}</div>)}<h3>Pembayaran</h3>
          {adminPayments.filter(p => JSON.stringify(p).toLowerCase().includes(adminSearch.toLowerCase()) || profileLabel(p.juragan_email).toLowerCase().includes(adminSearch.toLowerCase()) || profileLabel(p.jagoan_email).toLowerCase().includes(adminSearch.toLowerCase())).map(p => <div key={p.id} className="gig"><h3>{rp(p.transfer_amount ?? p.nominal)} · {p.status === 'pending_admin' ? 'Menunggu pembayaran' : p.status === 'funds_held' ? 'Dana masuk' : p.status === 'completed' ? 'Kerjaan selesai' : p.status === 'payout_done' ? 'Payout terkirim' : p.status}</h3>
            <div className="detail-list"><p><b>Juragan</b><span>{profileLabel(p.juragan_email)}</span></p><p><b>Jagoan</b><span>{profileLabel(p.jagoan_email)}</span></p><p><b>Nominal</b><span>{rp(p.nominal)}</span></p><p><b>Kode unik</b><span>{p.unique_code}</span></p><p><b>Payout Jagoan</b><span>{rp(p.net)}</span></p><p><b>Bukti bayar</b><span>{p.proof_hash ? 'Ada' : 'Belum'}</span></p></div>
            {p.status === 'pending_admin' && <><button onClick={() => setPaymentStatus(p.id, 'funds_held')}>Dana Masuk</button>{' '}<button className="secondary" onClick={() => setPaymentStatus(p.id, 'rejected')}>Tolak</button></>}
            {p.status === 'funds_held' && <button onClick={() => setPaymentStatus(p.id, 'completed')}>Kerjaan Selesai</button>}
            {p.status === 'completed' && <button onClick={() => setPaymentStatus(p.id, 'payout_done')}>Payout Sudah Ditransfer</button>}
          </div>)}
        </section>
      )}

      {tab === 'akun' && (userEmail ? (
        <section className="card"><h2>Akun Saya</h2><p className="guide">👉 Atur username dan Profil Jagoan di sini. Profil Jagoan yang disimpan akan muncul di tab Panggil.</p><p>Sedang masuk sebagai <b>{userEmail}</b></p>
          {myProfile ? <p>Username <b>@{myProfile.username}</b> · ID <b>19K-{String(myProfile.user_no).padStart(6, '0')}</b></p> : <p className="muted">Buat username biar gampang dicari admin dan pengguna lain.</p>}
          <label>Foto profil</label>{avatarUrl&&<img className="avatar" src={avatarUrl} alt="Foto profil"/>}<input type="file" accept="image/*" onChange={e=>{const f=e.target.files?.[0];if(!f)return;const r=new FileReader();r.onload=()=>{setAvatarUrl(String(r.result));localStorage.setItem('avatar:'+userEmail,String(r.result))};r.readAsDataURL(f)}}/><label>Username</label><p className="muted">3–20 karakter, huruf kecil, angka, underscore (_) atau tanda minus (-). Contoh: admin-andi</p><input value={username} onChange={e => setUsername(e.target.value.toLowerCase())} placeholder="contoh: andi_jakarta" />
          <label>Nama tampilan</label><input value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="Nama kamu" />
          <h3>Profil Jagoan</h3><p className="muted">Isi ini kalau mau muncul di menu Panggil.</p><label>Keahlian utama</label><input value={jagoanForm.headline} onChange={e=>setJagoanForm({...jagoanForm,headline:e.target.value})} placeholder="Fotografer acara"/><label>Skill</label><input value={jagoanForm.skills} onChange={e=>setJagoanForm({...jagoanForm,skills:e.target.value})} placeholder="Fotografi, Video Editing"/><label>Tarif (Rp)</label><input type="number" value={jagoanForm.rate} onChange={e=>setJagoanForm({...jagoanForm,rate:e.target.value})}/><label>Kota</label><input value={jagoanForm.city} onChange={e=>setJagoanForm({...jagoanForm,city:e.target.value})}/><button className="secondary" onClick={saveJagoan}>Simpan Profil Jagoan</button><hr/><h3>Buat / Ganti Password</h3><p className="muted">Kalau masuk pakai kode email, kamu bisa buat password di sini. Nanti bisa masuk pakai email + password juga.</p>{passwordMsg && <div role="alert" style={{background:'#fff4cc',border:'2px solid #e6b800',color:'#5c4300',borderRadius:12,padding:'12px 14px',fontWeight:700,margin:'10px 0'}}>{passwordMsg}</div>}<label>Password baru</label><input type="password" autoComplete="new-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="minimal 8 karakter"/><label>Ulangi password baru</label><input type="password" autoComplete="new-password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="ketik lagi password baru"/><button className="secondary" onClick={async()=>{if(newPassword.length<8)return setPasswordMsg('Password minimal 8 karakter ya.');if(newPassword!==confirmPassword)return setPasswordMsg('Password ulangan tidak sama.');const {error}=await supabase!.auth.updateUser({password:newPassword});if(error)setPasswordMsg('Gagal simpan password: '+error.message);else{setNewPassword('');setConfirmPassword('');setPasswordMsg('✅ Password berhasil disimpan.');setNotice('Password berhasil disimpan.')}}}>Simpan Password</button><hr/><button disabled={!username.trim() || (myProfile?.username === username && (myProfile?.display_name ?? '') === displayName)} onClick={saveProfile}>Simpan Profil</button>{' '}<button className="logout-action" onClick={logout}>Keluar</button></section>
      ) : (
              <section className="card" style={{maxWidth:440,margin:'24px auto',textAlign:'center'}}><h2 style={{marginBottom:6}}>{authMode==='login'?'Masuk':'Daftar'}</h2><p className="muted" style={{marginTop:0}}>{authMode==='login'?'Masuk untuk melihat dan mengajukan kerjaan':'Buat akun gratis untuk mulai di 19JutaKerja'}</p>{authMsg && <div role="alert" style={{background:'#fff4cc',border:'2px solid #e6b800',color:'#5c4300',borderRadius:12,padding:'14px 16px',fontWeight:700,margin:'12px 0',textAlign:'left'}}>⚠️ {authMsg}</div>}{otpSent ? <><p className="guide" style={{textAlign:'left'}}>✅ Kode sudah dikirim ke <b>{email}</b>. Cek email kamu, lalu masukkan kodenya di sini.</p><label style={{textAlign:'left',display:'block'}}>Kode 8 digit</label><input autoFocus autoComplete="one-time-code" inputMode="numeric" style={{fontSize:28,letterSpacing:6,textAlign:'center'}} value={otpCode} onChange={e=>setOtpCode(e.target.value.replace(/\D/g,'').slice(0,8))} placeholder="--------" /><button style={{width:'100%'}} onClick={async()=>{if(!supabase)return;const {error}=await supabase.auth.verifyOtp({email,token:otpCode,type:'email'});if(error)setAuthMsg('Kode salah atau sudah kedaluwarsa. Minta kode baru ya.');else{setNotice('Berhasil masuk.');setTab('beranda')}}}>Masuk</button><p className="muted">Belum dapat kode? Cek Spam/Promosi.</p><button className="secondary" onClick={()=>{setOtpSent(false);setOtpCode('');setAuthMsg('')}}>Kirim Ulang / Ganti Email</button></> : <><button className="secondary" disabled title="Login Google belum aktif" style={{width:'100%',display:'flex',alignItems:'center',justifyContent:'center',gap:10,padding:'12px 14px'}}><span aria-hidden="true" style={{display:'inline-flex',alignItems:'center',justifyContent:'center',width:22,height:22,borderRadius:'50%',background:'#fff',border:'1px solid #cbdccb',color:'#1a6b4a',fontWeight:800}}>G</span>Lanjut dengan Google — belum aktif</button><div style={{display:'flex',alignItems:'center',gap:12,margin:'18px 0',color:'#716a5e',fontSize:13}}><span style={{flex:1,borderTop:'1px solid #e7dfd2'}}/><span>atau</span><span style={{flex:1,borderTop:'1px solid #e7dfd2'}}/></div><div style={{textAlign:'left'}}><label>Email</label><input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="email kamu" /><label>Password</label><div style={{position:'relative'}}><input type={showPassword?'text':'password'} autoComplete={authMode==='login'?'current-password':'new-password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="password kamu" style={{paddingRight:48}} /><button type="button" className="secondary" aria-label={showPassword?'Sembunyikan password':'Tampilkan password'} onClick={()=>setShowPassword(v=>!v)} style={{position:'absolute',right:6,top:6,padding:'6px 10px',border:'0',background:'transparent'}}>{showPassword?'🙈':'👁️'}</button></div></div><div id="turnstile-box" style={{ margin: '12px 0' }}></div><button disabled={!email.includes('@')||password.length<8} style={{width:'100%',padding:'14px 16px',fontSize:17}} onClick={() => handleAuth(authMode)}>{authMode==='login'?'Masuk':'Buat Akun'}</button><div style={{display:'flex',flexDirection:'column',gap:8,marginTop:18}}>{authMode==='login' ? <><button type="button" className="secondary" style={{border:'0',background:'transparent',padding:4}} onClick={() => {setAuthMode('register');setAuthMsg('');window.scrollTo({top:0,behavior:'smooth'})}}>Buat akun gratis</button><button type="button" className="secondary" style={{border:'0',background:'transparent',padding:4}} onClick={async()=>{if(!email.includes('@'))return setAuthMsg('Isi email yang benar dulu ya, baru klik Lupa password.');if(!supabase)return;setAuthMsg('Mengirim link reset password…');const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin});if(error)setAuthMsg('Gagal kirim link reset: '+error.message);else setAuthMsg('Link reset password sudah dikirim ke '+email+'. Cek Inbox atau Spam/Promosi ya.')}}>Lupa password?</button></> : <button type="button" className="secondary" style={{border:'0',background:'transparent',padding:4}} onClick={() => {setAuthMode('login');setAuthMsg('');window.scrollTo({top:0,behavior:'smooth'})}}>Sudah punya akun? Masuk</button>}</div>{authMode==='login' && <><div style={{display:'flex',alignItems:'center',gap:12,margin:'18px 0',color:'#716a5e',fontSize:13}}><span style={{flex:1,borderTop:'1px solid #e7dfd2'}}/><span>atau</span><span style={{flex:1,borderTop:'1px solid #e7dfd2'}}/></div><p className="muted" style={{textAlign:'center',margin:'0 0 8px'}}>Masuk pakai kode email — isi email di atas dulu</p><button className="secondary" disabled={!email.includes('@')} style={{width:'100%'}} onClick={async()=>{if(!supabase||!email)return setAuthMsg('Isi email dulu ya.');if(!captchaToken)return setAuthMsg('Centang verifikasi dulu ya.');setAuthMsg('Mengirim kode…');const {error}=await supabase.auth.signInWithOtp({email,options:{captchaToken,emailRedirectTo:window.location.origin}});if(error)setAuthMsg('Gagal kirim kode: '+error.message);else{setOtpSent(true);setAuthMsg('');setNotice('Kode sudah dikirim. Cek email kamu ya.')}}}>Kirim Kode ke Email</button></>}</>}</section>
      ))}

      <nav className="bottom">
        {([['beranda', '⌂ Beranda'], ['pasang', '＋ Pasang'], ['panggil', '☎ Panggil'], ['chat', '💬 Chat'], ['bayar', '▣ Bayar'], ['gigsaya', '▤ Kerjaan Saya'], ['wallet', '◉ Wallet'], ...(isAdmin ? [['admin', 'Admin']] as const : [])] as const).map(([k, label]) => (
          <button key={k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{label}</button>
        ))}
      </nav>
    </div>
  )
}
