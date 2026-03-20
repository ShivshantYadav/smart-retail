import React, { useRef } from 'react';
import { billingAPI } from '../../services/api';
import toast from 'react-hot-toast';
import './PrintBill.css';

export default function PrintBill({ bill, onClose }) {
  const printRef = useRef();

  const handlePrint = () => {
    const content = printRef.current.innerHTML;
    const win = window.open('', '_blank', 'width=380,height=700');
    win.document.write(`<html><head><title>Bill - ${bill.invoiceNumber}</title>
      <style>
        *{margin:0;padding:0;box-sizing:border-box}
        body{font-family:'Courier New',monospace;font-size:12px;width:80mm;margin:0 auto;padding:4mm}
        .center{text-align:center} .bold{font-weight:bold} .big{font-size:16px}
        .line{border-top:1px dashed #000;margin:6px 0}
        .row{display:flex;justify-content:space-between;margin:3px 0}
        .total-row{display:flex;justify-content:space-between;font-weight:bold;font-size:14px;margin:4px 0}
        .footer{text-align:center;font-size:10px;margin-top:8px}
        .item-name{flex:1;padding-right:8px}
        .qr-img{display:block;margin:8px auto;width:80px;height:80px}
      </style></head><body>${content}</body></html>`);
    win.document.close();
    win.focus();
    setTimeout(() => { win.print(); win.close(); }, 500);
  };

  const handleWhatsApp = async () => {
    try {
      await billingAPI.sendReceipt(bill.id, { whatsapp: true, email: false });
      toast.success('Receipt sent via WhatsApp!');
    } catch { toast.error('WhatsApp send failed'); }
  };

  const handleEmail = async () => {
    try {
      await billingAPI.sendReceipt(bill.id, { whatsapp: false, email: true });
      toast.success('Receipt sent via Email!');
    } catch { toast.error('Email send failed'); }
  };

  const store = bill.store || {};
  const items = bill.items || [];
  const now = new Date(bill.paidAt || bill.createdAt);

  return (
    <div className="modal-overlay">
      <div className="modal modal-md">
        <div className="modal-header">
          <span className="modal-title">🧾 Bill Generated Successfully</span>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>

        {/* Action Buttons */}
        <div className="bill-actions no-print">
          <button className="btn btn-primary" onClick={handlePrint}>🖨️ Print Bill</button>
          <button className="btn btn-success" onClick={handleWhatsApp}>
            📱 Send WhatsApp
          </button>
          <button className="btn btn-outline" onClick={handleEmail}>📧 Send Email</button>
          <button className="btn btn-outline" onClick={onClose}>New Bill</button>
        </div>

        {/* Receipt Preview */}
        <div className="receipt-wrapper">
          <div ref={printRef} className="receipt">
            {/* Header */}
            <div className="center bold big">{store.name || 'SmartRetail'}</div>
            <div className="center">{store.address || ''}</div>
            <div className="center">{store.city}{store.pincode ? ' - ' + store.pincode : ''}</div>
            {store.phone && <div className="center">Ph: {store.phone}</div>}
            {store.gstNumber && <div className="center">GSTIN: {store.gstNumber}</div>}
            <div className="line" />

            <div className="center bold">TAX INVOICE</div>
            <div className="row"><span>Invoice#</span><span className="bold">{bill.invoiceNumber}</span></div>
            <div className="row"><span>Date</span><span>{now.toLocaleDateString('en-IN')}</span></div>
            <div className="row"><span>Time</span><span>{now.toLocaleTimeString('en-IN')}</span></div>
            {bill.cashier && <div className="row"><span>Cashier</span><span>{bill.cashier.name || bill.cashier.username}</span></div>}
            {bill.customer && (
              <>
                <div className="row"><span>Customer</span><span>{bill.customer.name || '-'}</span></div>
                <div className="row"><span>Phone</span><span>{bill.customer.phone}</span></div>
                <div className="row"><span>Tier</span><span>{bill.customer.tier}</span></div>
              </>
            )}
            <div className="line" />

            {/* Items */}
            <div className="bold" style={{ marginBottom: 4 }}>ITEMS</div>
            <div className="line" />
            {items.map((item, i) => (
              <div key={i}>
                <div style={{ fontWeight: 600, fontSize: 11 }}>{i + 1}. {item.productName}</div>
                <div className="row" style={{ fontSize: 11, paddingLeft: 12 }}>
                  <span>{item.quantity} x ₹{parseFloat(item.unitPrice).toFixed(2)}</span>
                  <span>{item.discountPct > 0 ? `(-${item.discountPct}%)` : ''}</span>
                  <span className="bold">₹{parseFloat(item.totalAmount).toFixed(2)}</span>
                </div>
                {item.gstPercentage > 0 && (
                  <div style={{ fontSize: 10, paddingLeft: 12, color: '#666' }}>
                    GST @{item.gstPercentage}%: ₹{parseFloat(item.gstAmount).toFixed(2)}
                  </div>
                )}
              </div>
            ))}
            <div className="line" />

            {/* Totals */}
            <div className="row"><span>Subtotal</span><span>₹{parseFloat(bill.subtotal || 0).toFixed(2)}</span></div>
            <div className="row"><span>Total GST</span><span>₹{parseFloat(bill.totalGst || 0).toFixed(2)}</span></div>
            {bill.couponDiscount > 0 && <div className="row"><span>Coupon ({bill.couponCode})</span><span>-₹{parseFloat(bill.couponDiscount).toFixed(2)}</span></div>}
            {bill.loyaltyDiscount > 0 && <div className="row"><span>Loyalty Discount</span><span>-₹{parseFloat(bill.loyaltyDiscount).toFixed(2)}</span></div>}
            <div className="line" />
            <div className="total-row">
              <span>GRAND TOTAL</span>
              <span>₹{parseFloat(bill.grandTotal || 0).toFixed(2)}</span>
            </div>
            <div className="row"><span>Payment</span><span>{bill.paymentMethod}</span></div>
            {bill.amountPaid && <div className="row"><span>Amount Paid</span><span>₹{parseFloat(bill.amountPaid).toFixed(2)}</span></div>}
            {bill.changeAmount > 0 && <div className="row"><span>Change</span><span>₹{parseFloat(bill.changeAmount).toFixed(2)}</span></div>}
            {bill.upiTransactionId && <div className="row"><span>UPI Ref</span><span style={{ fontSize: 10 }}>{bill.upiTransactionId}</span></div>}
            <div className="line" />

            {/* Loyalty */}
            {bill.loyaltyPointsEarned > 0 && (
              <div className="center" style={{ margin: '6px 0', fontSize: 11 }}>
                ⭐ Points Earned: +{bill.loyaltyPointsEarned}
              </div>
            )}
            {bill.customer?.loyaltyPoints !== undefined && (
              <div className="center" style={{ fontSize: 11 }}>
                Total Points Balance: {bill.customer.loyaltyPoints + (bill.loyaltyPointsEarned || 0)}
              </div>
            )}

            {/* QR of bill */}
            {bill.id && (
              <div style={{ textAlign: 'center', margin: '8px 0' }}>
                <div style={{ fontSize: 10, marginBottom: 4 }}>Scan to verify bill</div>
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=80x80&data=${encodeURIComponent('BILL:' + bill.invoiceNumber)}`}
                  alt="Bill QR" style={{ width: 80, height: 80 }}
                />
              </div>
            )}

            <div className="line" />
            <div className="center" style={{ fontSize: 11 }}>Thank you for shopping!</div>
            <div className="center" style={{ fontSize: 10, marginTop: 4 }}>Powered by SmartRetail PRO</div>
            <div style={{ height: 16 }} />
          </div>
        </div>
      </div>
    </div>
  );
}
