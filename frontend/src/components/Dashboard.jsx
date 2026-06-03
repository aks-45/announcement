import { useState } from 'react';

export default function Dashboard({ onSubmit, loading }) {
  const [form, setForm] = useState({ batchNumber: '', batchTiming: '', classroomNumber: '', floorNumber: '' });

  const handleChange = (event) => {
    setForm({ ...form, [event.target.name]: event.target.value });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit(form);
  };

  return (
    <section className="page-card">
      <h2>Create Announcement</h2>
      <p>Send movement instructions to classrooms and batches across the institute.</p>
      <form className="grid-form" onSubmit={handleSubmit}>
        <label>
          Batch Number
          <input name="batchNumber" value={form.batchNumber} onChange={handleChange} required />
        </label>
        <label>
          Batch Timing
          <input name="batchTiming" value={form.batchTiming} onChange={handleChange} required placeholder="e.g. 10:00 AM - 12:00 PM" />
        </label>
        <label>
          Classroom Number
          <input name="classroomNumber" value={form.classroomNumber} onChange={handleChange} required />
        </label>
        <label>
          Floor Number
          <input name="floorNumber" value={form.floorNumber} onChange={handleChange} required />
        </label>
        <button type="submit" disabled={loading}>{loading ? 'Queueing announcement...' : 'Submit Announcement'}</button>
      </form>
    </section>
  );
}
