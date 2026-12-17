import { checkoutRequestId } from '@/lib/cart-actions';
import {api, session, Quote, SavedOrder} from '@/lib/api';
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, Check, CreditCard, Wallet, Banknote } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { formatPrice } from '@/utils/helpers';
import { useToast } from '@/context/ToastContext';
import { useSiteContent } from '@/context/SiteContentContext';
import { getProductImageSources } from '@/lib/product-images';

export default function Checkout() {
  const { content } = useSiteContent();
  const steps = content.pages.checkout.steps;
  const { items, subtotal, clearCart, loading, busy, error: cartError, refresh } = useCart();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [currentStep, setCurrentStep] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    province: '',
    postalCode: '',
    country: 'Pakistan',
  });
  const [paymentMethod, setPaymentMethod] = useState('cod');

  const [savedAddresses,setSavedAddresses]=useState<any[]>([]);
  useEffect(()=>{session().then(s=>{if(s.user)return api<any[]>('/addresses').then(setSavedAddresses)}).catch(()=>{})},[]);
  const [settings,setSettings]=useState<any>(null);
  const [quote,setQuote]=useState<Quote|null>(null);
  const [coupon,setCoupon]=useState('');
  const [error,setError]=useState('');
  const idempotency=useRef(checkoutRequestId());
  const pending=useRef(false);
  useEffect(()=>{try{const pending=JSON.parse(sessionStorage.getItem('novae-pending-checkout')||'null');if(pending?.id)api<SavedOrder>(`/orders/by-key/${pending.id}`).then(o=>{sessionStorage.removeItem('novae-pending-checkout');navigate(`/order-confirmation?id=${o.id}`)}).catch(()=>{})}catch{}},[]);
  useEffect(()=>{api('/config').then(setSettings).catch(e=>setError(e.message))},[]);
  useEffect(()=>{setQuote(null);idempotency.current=checkoutRequestId()},[formData,coupon,items]);
  const freeShippingThreshold = (settings?.freeThreshold||10000)/100;
  const shippingCost = quote ? quote.shipping/100 : subtotal>=freeShippingThreshold ? 0 : (settings?.standard??30000)/100;
  const total = quote ? quote.total/100 : subtotal+shippingCost;
  const payload=()=>({address:formData,shippingMethod:'standard',paymentMethod:'cod',coupon});

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const validateStep = () => {
    if (currentStep === 0) {
      return formData.fullName.trim().length>=2 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email) && formData.phone.trim().length>=5 && formData.address.trim().length>=5 && formData.city.trim().length>=2 && formData.postalCode.trim().length>=2;
    }
    return true;
  };

  const handleNext = async () => {
    if (!validateStep()) {
      setError('Enter your full name, a valid email, phone number, street address, city and postal code.');
      addToast('Please complete the required delivery details, including phone number.', 'error');
      return;
    }
    setError('');
    if(currentStep===2){
      setIsProcessing(true);setError('');
      try{setQuote(await api<Quote>('/checkout/quote',{method:'POST',body:payload()}));setCurrentStep(3)}catch(e){setError((e as Error).message)}finally{setIsProcessing(false)}
      return;
    }
    if (currentStep < steps.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      handlePlaceOrder();
    }
  };

  const handlePlaceOrder = async () => {
    if(pending.current||!quote)return;
    pending.current=true;setIsProcessing(true);setError('');
    const key='novae-pending-checkout';
    const body={...payload(),quoteFingerprint:quote.fingerprint};
    let saved;try{saved=JSON.parse(sessionStorage.getItem(key)||'null')}catch{}
    const request=JSON.stringify(body);
    if(saved?.request===request)idempotency.current=saved.id;
    try{sessionStorage.setItem(key,JSON.stringify({id:idempotency.current,request}))}catch{};
    try {
      const order=await api<SavedOrder>('/orders',{method:'POST',body,headers:{'Idempotency-Key':idempotency.current}});
      try{sessionStorage.removeItem(key)}catch{};
      navigate(`/order-confirmation?id=${order.id}`);
      clearCart();
    } catch(e) {setError((e as Error).message)} finally {pending.current=false;setIsProcessing(false)}
  };
  if(loading)return <div className="section-padding pt-32">Loading cart…</div>;
  if(cartError && items.length===0)return <div className="section-padding pt-32 pb-20"><h1 className="text-2xl mb-4">Unable to load checkout</h1><p role="alert">{cartError}</p><button className="btn-primary mt-5" disabled={busy} onClick={()=>void refresh()}>Retry loading cart</button></div>;
  if (items.length === 0) {
    return (
      <div className="min-h-screen pt-24 flex flex-col items-center justify-center px-4">
        <h1 className="text-2xl font-bold text-nova-900">{content.pages.checkout.emptyTitle}</h1>
        <p className="text-nova-500 mt-2 mb-8">{content.pages.checkout.emptyDescription}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-20 lg:pt-24 bg-nova-50">
      <div className="section-padding py-8 lg:py-12">
        {/* Step Indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-center gap-2 md:gap-4">
            {steps.map((step, idx) => (
              <div key={step} className="flex items-center gap-2 md:gap-4">
                <div className={`flex items-center gap-2 ${idx <= currentStep ? 'text-nova-900' : 'text-nova-400'}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                    idx < currentStep ? 'bg-green-600 text-white' : idx === currentStep ? 'bg-nova-900 text-white' : 'bg-nova-200 text-nova-600'
                  }`}>
                    {idx < currentStep ? <Check className="w-4 h-4" /> : idx + 1}
                  </div>
                  <span className="hidden md:inline text-sm font-medium">{step}</span>
                </div>
                {idx < steps.length - 1 && <ChevronRight className="w-4 h-4 text-nova-400" />}
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12 max-w-6xl mx-auto">
          {/* Main Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Step 1: Information */}
            {currentStep === 0 && (
              <div className="bg-white p-6 md:p-8 rounded-lg shadow-sm">
                <h2 className="text-lg font-semibold text-nova-900 mb-6">{content.pages.checkout.contactTitle}</h2>
                {savedAddresses.length>0&&<label className="block mb-5">Use a saved address<select className="field" defaultValue="" onChange={e=>{const a=savedAddresses.find(x=>x.id===e.target.value);if(a)setFormData(a.data)}}><option value="">Enter a new address</option>{savedAddresses.map(a=><option key={a.id} value={a.id}>{a.data.fullName} — {a.data.address}</option>)}</select></label>}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-nova-700 mb-1">Full Name *</label>
                    <input type="text" name="fullName" value={formData.fullName} onChange={handleInputChange} className="w-full px-4 py-2.5 border border-nova-300 rounded-lg focus:ring-2 focus:ring-nova-900 focus:border-transparent outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-nova-700 mb-1">Email *</label>
                    <input type="email" name="email" value={formData.email} onChange={handleInputChange} className="w-full px-4 py-2.5 border border-nova-300 rounded-lg focus:ring-2 focus:ring-nova-900 focus:border-transparent outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-nova-700 mb-1">Phone *</label>
                    <input type="tel" name="phone" value={formData.phone} onChange={handleInputChange} className="w-full px-4 py-2.5 border border-nova-300 rounded-lg focus:ring-2 focus:ring-nova-900 focus:border-transparent outline-none" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-nova-700 mb-1">Address *</label>
                    <input type="text" name="address" value={formData.address} onChange={handleInputChange} className="w-full px-4 py-2.5 border border-nova-300 rounded-lg focus:ring-2 focus:ring-nova-900 focus:border-transparent outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-nova-700 mb-1">City *</label>
                    <input type="text" name="city" value={formData.city} onChange={handleInputChange} className="w-full px-4 py-2.5 border border-nova-300 rounded-lg focus:ring-2 focus:ring-nova-900 focus:border-transparent outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-nova-700 mb-1">Province/State</label>
                    <input type="text" name="province" value={formData.province} onChange={handleInputChange} className="w-full px-4 py-2.5 border border-nova-300 rounded-lg focus:ring-2 focus:ring-nova-900 focus:border-transparent outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-nova-700 mb-1">Postal Code *</label>
                    <input type="text" name="postalCode" value={formData.postalCode} onChange={handleInputChange} className="w-full px-4 py-2.5 border border-nova-300 rounded-lg focus:ring-2 focus:ring-nova-900 focus:border-transparent outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-nova-700 mb-1">Country</label>
                    <select name="country" value={formData.country} onChange={handleInputChange} className="w-full px-4 py-2.5 border border-nova-300 rounded-lg focus:ring-2 focus:ring-nova-900 focus:border-transparent outline-none bg-white">
                      {(settings?.countries||[]).map((country:string)=><option key={country}>{country}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Shipping */}
            {currentStep === 1 && (
              <div className="bg-white p-6 md:p-8 rounded-lg shadow-sm space-y-4">
                <h2 className="text-lg font-semibold text-nova-900 mb-4">{content.pages.checkout.shippingTitle}</h2>
                <label className="flex items-center justify-between p-4 border-2 border-nova-900 bg-nova-50 rounded-lg">
                  <div className="flex items-center gap-4">
                    <input type="radio" name="shipping" value="standard" checked readOnly className="w-4 h-4 text-nova-900" />
                    <div>
                      <p className="font-medium text-nova-900">Standard Delivery</p>
                      <p className="text-sm text-nova-500">5-7 business days</p>
                    </div>
                  </div>
                  <span className="font-semibold text-nova-900">{subtotal >= freeShippingThreshold ? 'Free' : formatPrice((settings?.standard??30000)/100)}</span>
                </label>
              </div>
            )}

            {/* Step 3: Payment */}
            {currentStep === 2 && (
              <div className="bg-white p-6 md:p-8 rounded-lg shadow-sm space-y-4">
                <h2 className="text-lg font-semibold text-nova-900 mb-4">{content.pages.checkout.paymentTitle}</h2>
                <label className="block">Coupon (optional)<input className="w-full p-3 border rounded mt-2" value={coupon} onChange={e=>setCoupon(e.target.value.toUpperCase())}/></label>
                <label className={`flex items-center gap-4 p-4 border-2 rounded-lg cursor-pointer transition-colors ${paymentMethod === 'card' ? 'border-nova-900 bg-nova-50' : 'border-nova-200'}`}>
                  <input disabled type="radio" name="payment" checked={paymentMethod === 'card'} onChange={() => setPaymentMethod('card')} className="w-4 h-4 text-nova-900" />
                  <CreditCard className="w-5 h-5 text-nova-600" />
                  <div>
                    <p className="font-medium text-nova-900">Credit / Debit Card</p>
                    <p className="text-sm text-nova-500">Unavailable — merchant payment provider is not configured</p>
                  </div>
                </label>
                <label className={`flex items-center gap-4 p-4 border-2 rounded-lg cursor-pointer transition-colors ${paymentMethod === 'paypal' ? 'border-nova-900 bg-nova-50' : 'border-nova-200'}`}>
                  <input disabled type="radio" name="payment" checked={paymentMethod === 'paypal'} onChange={() => setPaymentMethod('paypal')} className="w-4 h-4 text-nova-900" />
                  <Wallet className="w-5 h-5 text-nova-600" />
                  <div>
                    <p className="font-medium text-nova-900">Digital Wallet</p>
                    <p className="text-sm text-nova-500">Unavailable — merchant payment provider is not configured</p>
                  </div>
                </label>
                <label className={`flex items-center gap-4 p-4 border-2 rounded-lg cursor-pointer transition-colors ${paymentMethod === 'cod' ? 'border-nova-900 bg-nova-50' : 'border-nova-200'}`}>
                  <input type="radio" name="payment" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} className="w-4 h-4 text-nova-900" />
                  <Banknote className="w-5 h-5 text-nova-600" />
                  <div>
                    <p className="font-medium text-nova-900">Cash on Delivery</p>
                    <p className="text-sm text-nova-500">Pay when you receive</p>
                  </div>
                </label>
              </div>
            )}

            {/* Step 4: Review */}
            {currentStep === 3 && (
              <div className="bg-white p-6 md:p-8 rounded-lg shadow-sm space-y-6">
                <h2 className="text-lg font-semibold text-nova-900">{content.pages.checkout.reviewTitle}</h2>

                <div className="border-b border-nova-100 pb-4">
                  <h3 className="font-medium text-nova-900 mb-2">Shipping Address</h3>
                  <p className="text-sm text-nova-600">{formData.fullName}</p>
                  <p className="text-sm text-nova-600">{formData.address}</p>
                  <p className="text-sm text-nova-600">{formData.city}, {formData.province} {formData.postalCode}</p>
                  <p className="text-sm text-nova-600">{formData.country}</p>
                </div>

                <div className="border-b border-nova-100 pb-4">
                  <h3 className="font-medium text-nova-900 mb-2">Shipping Method</h3>
                  <p className="text-sm text-nova-600">Standard Delivery (5-7 days)</p>
                </div>

                <div>
                  <h3 className="font-medium text-nova-900 mb-2">Payment Method</h3>
                  <p className="text-sm text-nova-600">{paymentMethod === 'card' ? 'Credit / Debit Card' : paymentMethod === 'paypal' ? 'Digital Wallet' : 'Cash on Delivery'}</p>
                </div>
              </div>
            )}

            <p className="text-sm text-nova-500">Cash on delivery stays unpaid until payment is collected.</p>
            {(error||cartError)&&<p role="alert" className="p-4 bg-red-50 text-red-700">{error||cartError}</p>}
            {cartError&&<button className="btn-secondary" disabled={busy} onClick={()=>void refresh()}>Refresh cart</button>}
            <div className="flex gap-4">
              {currentStep > 0 && (
                <button onClick={() => setCurrentStep(prev => prev - 1)} className="btn-secondary">
                  Back
                </button>
              )}
              <button onClick={handleNext} disabled={isProcessing||busy||(currentStep===3&&!quote)} className="btn-primary flex-1">
                {isProcessing ? 'Processing...' : currentStep === steps.length - 1 ? 'Place Order' : 'Continue'}
              </button>
            </div>
          </div>

          {/* Order Summary Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white p-6 rounded-lg shadow-sm sticky top-24">
              <h2 className="text-lg font-semibold text-nova-900 mb-4">{content.pages.checkout.summaryTitle}</h2>
              <div className="space-y-3 mb-4 max-h-60 overflow-y-auto">
                {items.map((item) => (
                  <div key={`${item.product.id}-${item.color}-${item.size}`} className="flex gap-3">
                    <img src={getProductImageSources(item.product.images[0]).src} alt="" className="w-12 h-16 object-contain rounded" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-nova-900 line-clamp-1">{item.product.name}</p>
                      <p className="text-xs text-nova-500">Qty: {item.quantity}</p>
                    </div>
                    <span className="text-sm font-medium">{formatPrice(item.product.price * item.quantity)}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-nova-100 pt-4 space-y-2 text-sm">
                <div className="flex justify-between text-nova-600">
                  <span>Subtotal {quote?'':'(estimate)'}</span>
                  <span>{formatPrice(quote?quote.subtotal/100:subtotal)}</span>
                </div>
                <div className="flex justify-between text-nova-600">
                  <span>Shipping</span>
                  <span>{shippingCost === 0 ? 'Free' : formatPrice(shippingCost)}</span>
                </div>
                {quote&&quote.discount>0&&<div className="flex justify-between"><span>Discount</span><span>−{formatPrice(quote.discount/100)}</span></div>}
                <div className="flex justify-between font-semibold text-nova-900 pt-2 border-t border-nova-100">
                  <span>Total</span>
                  <span>{formatPrice(total)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
