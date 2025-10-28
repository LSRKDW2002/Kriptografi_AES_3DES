import { useState } from 'react';
import axios from 'axios';

function App() {
  const [file, setFile] = useState(null);
  const [key, setKey] = useState('');
  const [algorithm, setAlgorithm] = useState('aes-cbc');
  const [result, setResult] = useState('');
  const [mode, setMode] = useState('encrypt');
  const [loading, setLoading] = useState(false);

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file || !key) {
      setResult('Error: Pilih file dan masukkan kunci!');
      return;
    }
    setLoading(true);
    setResult('');

    const formData = new FormData();
    formData.append('file', file);
    formData.append('key', key);
    formData.append('algorithm', algorithm);

    try {
      let response;
      if (mode === 'encrypt') {
        response = await axios.post('http://localhost:3000/encrypt-file', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        response = await axios.post('http://localhost:3000/decrypt-file', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }
      const { filePath } = response.data;
      const downloadUrl = `http://localhost:3000/download/${filePath}`;
      setResult(`File diproses! Download: <a href="${downloadUrl}" download>Click here</a>`);
    } catch (error) {
      setResult('Error: ' + (error.response?.data?.error || 'Server error!'));
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="bg-white p-8 rounded-lg shadow-lg w-full max-w-md">
        <h1 className="text-2xl font-bold mb-6 text-center text-gray-800">Kriptografi Video</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">File:</label>
            <input
              type="file"
              // Hapus accept=".mp4,.avi", jadi all files
              onChange={handleFileChange}
              className="mt-1 p-2 w-full border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Kunci:</label>
            <input
              type="text"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              className="mt-1 p-2 w-full border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Masukkan kunci (minimal 8 karakter)"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Algoritma:</label>
            <select
              value={algorithm}
              onChange={(e) => setAlgorithm(e.target.value)}
              className="mt-1 p-2 w-full border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="aes-cbc">AES-256-CBC</option>
              <option value="triple-des">Triple DES</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Mode:</label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              className="mt-1 p-2 w-full border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="encrypt">Enkripsi</option>
              <option value="decrypt">Dekripsi</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white p-2 rounded-md hover:bg-blue-700 disabled:bg-gray-400"
          >
            {loading ? 'Memproses...' : 'Proses'}
          </button>
        </form>
        {result && (
          <div className="mt-6 p-4 bg-gray-50 rounded-md">
            <h2 className="text-lg font-semibold text-gray-800">Hasil:</h2>
            <p className="mt-2 break-words text-gray-700" dangerouslySetInnerHTML={{ __html: result }} />
          </div>
        )}
      </div>
    </div>
  );
}

export default App;