import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, CreditCard } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useCart } from '@/context/CartContext';
import { toast } from 'sonner';

const steps = ['Shipping', 'Payment', 'Confirmation'];

const Checkout = () => {
  const [currentStep, setCurrentStep] = useState(0);
  const { subtotal, clearCart, items } = useCart();
  const shipping = subtotal > 100 ? 0 : 12;
  const tax = subtotal * 0.08;
  const total = subtotal + shipping + tax;

  const [shippingInfo, setShippingInfo] = useState({
    fullName: '',
    street: '',
    apt: '',
    city: '',
    state: '',
    zip: '',
    country: '',
    email: '',
    phone: '',
  });

  const [shippingErrors, setShippingErrors] = useState({});

  const [paymentInfo, setPaymentInfo] = useState({
    cardNumber: '',
    expiry: '',
    cvv: '',
    cardholderName: '',
  });

  const [paymentErrors, setPaymentErrors] = useState({});
  const [paymentMethod, setPaymentMethod] = useState('razorpay');
  const validateShipping = () => {
    const errors = {};

    if (!shippingInfo.fullName.trim()) errors.fullName = 'Full name is required.';
    if (!shippingInfo.street.trim()) errors.street = 'Street address is required.';
    if (!shippingInfo.city.trim()) errors.city = 'City is required.';
    if (!shippingInfo.state.trim()) errors.state = 'State is required.';
    if (!shippingInfo.zip.trim()) errors.zip = 'Zip code is required.';
    if (!shippingInfo.country.trim()) errors.country = 'Country is required.';
    if (!shippingInfo.email.trim()) {
      errors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(shippingInfo.email)) {
      errors.email = 'Please enter a valid email.';
    }
    if (!shippingInfo.phone.trim()) errors.phone = 'Phone is required.';

    setShippingErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validatePayment = () => {
    // We are delegating payment to Razorpay, but if you still want to mock it for the demo:
    // we just return true.
    return true;
  };

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleNext = async () => {
    if (currentStep === 0) {
      const ok = validateShipping();
      if (!ok) return;
      setCurrentStep(1);
    } else if (currentStep === 1) {
      if (total <= 0) {
          toast.error("Cart is empty");
          return;
      }
      const userId = localStorage.getItem('userId');
      if (!userId) {
          toast.error("Please login to proceed with checkout.");
          return;
      }

      if (paymentMethod === 'cod') {
          try {
              const codRes = await fetch("http://localhost:5000/api/cod/create-order", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ 
                    totalAmount: total, 
                    userId, 
                    products: items.map(i => ({ productId: i.id, quantity: i.quantity, price: i.price })) 
                  })
              });
              const codData = await codRes.json();
              if (codRes.ok) {
                  clearCart();
                  toast.success("Order placed successfully via Cash on Delivery!");
                  setCurrentStep(2);
              } else {
                  throw new Error(codData.message || "Could not place COD order");
              }
          } catch (error) {
              toast.error(error.message);
          }
          return;
      }

      const res = await loadRazorpayScript();
      if (!res) {
          toast.error("Razorpay SDK failed to load. Are you online?");
          return;
      }

      try {
          const orderResponse = await fetch("http://localhost:5000/api/payment/create-order", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ 
                totalAmount: total, 
                userId, 
                products: items.map(i => ({ productId: i.id, quantity: i.quantity, price: i.price })) 
              })
          });
          const orderData = await orderResponse.json();

          if (!orderResponse.ok) throw new Error(orderData.message || "Could not create order");

          const options = {
              key: orderData.keyId, // Dynamically uses the Key ID from your backend .env
              amount: orderData.amount,
              currency: "INR",
              name: "Atelier Vogue",
              description: "Test Transaction",
              order_id: orderData.id,
              handler: async function (response) {
                  try {
                      const verifyRes = await fetch("http://localhost:5000/api/payment/verify", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                              razorpay_order_id: response.razorpay_order_id,
                              razorpay_payment_id: response.razorpay_payment_id,
                              razorpay_signature: response.razorpay_signature,
                              userId
                          })
                      });
                      const verifyData = await verifyRes.json();
                      if (verifyRes.ok) {
                          clearCart();
                          toast.success("Payment successful!");
                          setCurrentStep(2);
                      } else {
                          toast.error(verifyData.message || "Payment verification failed");
                      }
                  } catch (error) {
                      toast.error("Payment verification failed");
                  }
              },
              prefill: {
                  name: shippingInfo.fullName || "User",
                  email: shippingInfo.email || "user@example.com",
                  contact: shippingInfo.phone || "9999999999"
              },
              theme: { color: "#000000" }
          };

          const paymentObject = new window.Razorpay(options);
          paymentObject.open();
      } catch (error) {
          toast.error(error.message);
      }
    }
  };

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="container mx-auto px-4 lg:px-8 py-12 lg:py-20 max-w-3xl">
        {/* Progress */}
        <div className="flex items-center justify-center mb-16">
          {steps.map((step, i) =>
          <div key={step} className="flex items-center">
              <div className="flex flex-col items-center">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium transition-all duration-300 ${i <= currentStep ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`
              }>
                  {i < currentStep ? <Check size={16} /> : i + 1}
                </div>
                <span className="text-xs tracking-wider uppercase mt-2">{step}</span>
              </div>
              {i < steps.length - 1 &&
            <div className={`w-20 lg:w-32 h-[1px] mx-2 mb-6 ${i < currentStep ? 'bg-primary' : 'bg-border'}`} />
            }
            </div>
          )}
        </div>

        {/* Step 1: Shipping */}
        {currentStep === 0 &&
        <div className="animate-fade-in">
            <h2 className="section-heading text-2xl mb-8">Shipping Information</h2>
            <div className="space-y-6">
              <div>
                <label className="text-xs tracking-[0.15em] uppercase font-medium block mb-2">Full Name</label>
                <input
                  className="w-full border border-border px-4 py-3 text-sm bg-transparent focus:outline-none focus:border-foreground transition-colors duration-200"
                  placeholder="Jane Doe"
                  value={shippingInfo.fullName}
                  onChange={(e) =>
                    setShippingInfo((prev) => ({ ...prev, fullName: e.target.value }))
                  }
                />
                {shippingErrors.fullName &&
                  <p className="text-xs text-destructive mt-1">{shippingErrors.fullName}</p>}
              </div>
              <div>
                <label className="text-xs tracking-[0.15em] uppercase font-medium block mb-2">Street Address</label>
                <input
                  className="w-full border border-border px-4 py-3 text-sm bg-transparent focus:outline-none focus:border-foreground transition-colors duration-200"
                  placeholder="123 Main Street"
                  value={shippingInfo.street}
                  onChange={(e) =>
                    setShippingInfo((prev) => ({ ...prev, street: e.target.value }))
                  }
                />
                {shippingErrors.street &&
                  <p className="text-xs text-destructive mt-1">{shippingErrors.street}</p>}
              </div>
              <div>
                <label className="text-xs tracking-[0.15em] uppercase font-medium block mb-2">Apt / Suite</label>
                <input
                  className="w-full border border-border px-4 py-3 text-sm bg-transparent focus:outline-none focus:border-foreground transition-colors duration-200"
                  placeholder="Optional"
                  value={shippingInfo.apt}
                  onChange={(e) =>
                    setShippingInfo((prev) => ({ ...prev, apt: e.target.value }))
                  }
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs tracking-[0.15em] uppercase font-medium block mb-2">City</label>
                  <input
                    className="w-full border border-border px-4 py-3 text-sm bg-transparent focus:outline-none focus:border-foreground transition-colors duration-200"
                    placeholder="New York"
                    value={shippingInfo.city}
                    onChange={(e) =>
                      setShippingInfo((prev) => ({ ...prev, city: e.target.value }))
                    }
                  />
                  {shippingErrors.city &&
                    <p className="text-xs text-destructive mt-1">{shippingErrors.city}</p>}
                </div>
                <div>
                  <label className="text-xs tracking-[0.15em] uppercase font-medium block mb-2">State</label>
                  <input
                    className="w-full border border-border px-4 py-3 text-sm bg-transparent focus:outline-none focus:border-foreground transition-colors duration-200"
                    placeholder="NY"
                    value={shippingInfo.state}
                    onChange={(e) =>
                      setShippingInfo((prev) => ({ ...prev, state: e.target.value }))
                    }
                  />
                  {shippingErrors.state &&
                    <p className="text-xs text-destructive mt-1">{shippingErrors.state}</p>}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs tracking-[0.15em] uppercase font-medium block mb-2">Zip Code</label>
                  <input
                    className="w-full border border-border px-4 py-3 text-sm bg-transparent focus:outline-none focus:border-foreground transition-colors duration-200"
                    placeholder="10001"
                    value={shippingInfo.zip}
                    onChange={(e) =>
                      setShippingInfo((prev) => ({ ...prev, zip: e.target.value }))
                    }
                  />
                  {shippingErrors.zip &&
                    <p className="text-xs text-destructive mt-1">{shippingErrors.zip}</p>}
                </div>
                <div>
                  <label className="text-xs tracking-[0.15em] uppercase font-medium block mb-2">Country</label>
                  <input
                    className="w-full border border-border px-4 py-3 text-sm bg-transparent focus:outline-none focus:border-foreground transition-colors duration-200"
                    placeholder="United States"
                    value={shippingInfo.country}
                    onChange={(e) =>
                      setShippingInfo((prev) => ({ ...prev, country: e.target.value }))
                    }
                  />
                  {shippingErrors.country &&
                    <p className="text-xs text-destructive mt-1">{shippingErrors.country}</p>}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs tracking-[0.15em] uppercase font-medium block mb-2">Email</label>
                  <input
                    className="w-full border border-border px-4 py-3 text-sm bg-transparent focus:outline-none focus:border-foreground transition-colors duration-200"
                    type="email"
                    placeholder="jane@email.com"
                    value={shippingInfo.email}
                    onChange={(e) =>
                      setShippingInfo((prev) => ({ ...prev, email: e.target.value }))
                    }
                  />
                  {shippingErrors.email &&
                    <p className="text-xs text-destructive mt-1">{shippingErrors.email}</p>}
                </div>
                <div>
                  <label className="text-xs tracking-[0.15em] uppercase font-medium block mb-2">Phone</label>
                  <input
                    className="w-full border border-border px-4 py-3 text-sm bg-transparent focus:outline-none focus:border-foreground transition-colors duration-200"
                    type="tel"
                    placeholder="+1 (555) 000-0000"
                    value={shippingInfo.phone}
                    onChange={(e) =>
                      setShippingInfo((prev) => ({ ...prev, phone: e.target.value }))
                    }
                  />
                  {shippingErrors.phone &&
                    <p className="text-xs text-destructive mt-1">{shippingErrors.phone}</p>}
                </div>
              </div>
              <button onClick={handleNext} className="btn-primary w-full mt-4">Continue to Payment</button>
            </div>
          </div>
        }

        {/* Step 2: Payment */}
        {currentStep === 1 &&
        <div className="animate-fade-in">
            <h2 className="section-heading text-2xl mb-8">Payment</h2>

            {/* Payment method tabs */}
            <div className="flex gap-4 mb-8">
              <button 
                onClick={() => setPaymentMethod('razorpay')}
                className={`px-6 py-3 text-xs tracking-wider uppercase border w-full text-center transition-colors ${paymentMethod === 'razorpay' ? 'bg-primary text-primary-foreground border-primary' : 'bg-transparent text-foreground border-border hover:border-foreground'}`}
              >
                  Razorpay
              </button>
              <button 
                onClick={() => setPaymentMethod('cod')}
                className={`px-6 py-3 text-xs tracking-wider uppercase border w-full text-center transition-colors ${paymentMethod === 'cod' ? 'bg-primary text-primary-foreground border-primary' : 'bg-transparent text-foreground border-border hover:border-foreground'}`}
              >
                  Cash on Delivery
              </button>
            </div>

            <div className="space-y-6">
              {paymentMethod === 'cod' && (
                <div className="bg-muted/30 border border-border p-6 rounded mt-4 text-center">
                  <p className="text-sm text-foreground mb-2 font-medium">Pay with Cash on Delivery</p>
                  <p className="text-xs text-muted-foreground">You can pay in cash to our courier when you receive the goods at your doorstep.</p>
                </div>
              )}
              <button onClick={handleNext} className="btn-primary w-full mt-4">
                {paymentMethod === 'razorpay' 
                  ? `Pay securely with Razorpay — Rs. ${total.toFixed(2)}` 
                  : `Place Order (COD) — Rs. ${total.toFixed(2)}`}
              </button>
            </div>
          </div>
        }

        {/* Step 3: Confirmation */}
        {currentStep === 2 &&
        <div className="animate-fade-in text-center py-12">
            <div className="w-20 h-20 bg-primary text-primary-foreground rounded-full flex items-center justify-center mx-auto mb-8">
              <Check size={32} />
            </div>
            <h2 className="section-heading text-3xl mb-4">Thank you for your order!</h2>
            <p className="text-sm text-muted-foreground mb-2">Your order has been confirmed and will be shipped soon.</p>
            <p className="text-sm font-medium mb-12">Order ID: <span className="font-heading text-lg">ATELIER12345</span></p>
            <div className="flex items-center justify-center gap-4">
              <Link to="/" className="btn-primary">Return Home</Link>
              <button className="btn-outline" onClick={() => window.print()}>Print Order</button>
            </div>
          </div>
        }
      </main>
      <Footer />
    </div>);

};

export default Checkout;