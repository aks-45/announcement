export default function HistoryTable({ history, loading, onRefresh }) {
  return (
    <section className="page-card">
      <div className="section-header">
        <div>
          <h2>Announcement History</h2>
          <p>Review all broadcast instructions and processing outcomes.</p>
        </div>
        <button onClick={onRefresh} disabled={loading}>{loading ? 'Refreshing...' : 'Refresh'}</button>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Batch</th>
              <th>Timing</th>
              <th>Classroom</th>
              <th>Floor</th>
              <th>Status</th>
              <th>Created</th>
              <th>Processed</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            {history.length ? history.map((item) => (
              <tr key={item.id}>
                <td>{item.batch_number}</td>
                <td>{item.batch_timing}</td>
                <td>{item.classroom_number}</td>
                <td>{item.floor_number}</td>
                <td><span className={`status ${item.status}`}>{item.status}</span></td>
                <td>{new Date(item.created_at).toLocaleString()}</td>
                <td>{item.processed_at ? new Date(item.processed_at).toLocaleString() : '-'}</td>
                <td>{item.playback_result || '-'}</td>
              </tr>
            )) : (
              <tr><td colSpan="8">No announcements available yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
