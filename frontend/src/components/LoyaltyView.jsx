import React, { useState } from 'react';

export default function LoyaltyView({ customers, onCreateCustomer }) {
  const [search, setSearch] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const filtered = customers.filter((c) => {
    const q = search.trim().toLowerCase();
    return !q || c.fullName.toLowerCase().includes(q) || c.loyaltyCode.toLowerCase().includes(q) || c.phone.includes(q);
  });

  async function handleRegister(e) {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const created = await onCreateCustomer({ fullName, phone });
      setFullName('');
      setPhone('');
      setMessage(`Registered ${created.fullName} (${created.loyaltyCode}) with 50 welcome points.`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="stack">
      <section className="panel">
        <h3>Register FreshMart Loyalty Member</h3>
        <p className="muted small">New members receive 50 welcome points. Earn 1 point per 500 RWF spent; redeem 1 point = 10 RWF.</p>
        {message && <div className="alert alert-success">{message}</div>}
        {error && <div className="alert alert-error">{error}</div>}
        <form className="grid-form" onSubmit={handleRegister}>
          <input
            className="input"
            placeholder="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
          <input
            className="input"
            placeholder="Phone (+250 788 ...)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
          <button type="submit" className="btn btn-primary">Register Member</button>
        </form>
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>Customer Loyalty Directory</h2>
            <p className="muted">{customers.length} active loyalty accounts across Kigali</p>
          </div>
          <input
            type="search"
            className="input"
            placeholder="Search name, code, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Loyalty Code</th>
                <th>Customer Name</th>
                <th>Phone</th>
                <th>Tier</th>
                <th>Points Balance</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id}>
                  <td><code>{c.loyaltyCode}</code></td>
                  <td><strong>{c.fullName}</strong></td>
                  <td>{c.phone}</td>
                  <td>
                    <span className={`badge tier-${c.tier.toLowerCase()}`}>{c.tier}</span>
                  </td>
                  <td><strong>{c.points} pts</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
