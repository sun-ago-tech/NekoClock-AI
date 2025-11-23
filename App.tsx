import React, { useState, useRef } from 'react';
import { editCatImage, detectSignboard } from './services/gemini';
import { BoundingBox, AppState, BoardShape, ClockStyle } from './types';
import { Spinner } from './components/Spinner';
import ClockOverlay from './components/ClockOverlay';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [processedImage, setProcessedImage] = useState<string | null>(null);
  const [boundingBox, setBoundingBox] = useState<BoundingBox | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  // Customization State
  const [boardShape, setBoardShape] = useState<BoardShape>('rectangle');
  const [clockStyle, setClockStyle] = useState<ClockStyle>({
    fontFamily: 'Doto, monospace',
    color: '#1e293b' // Slate-800
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setOriginalImage(reader.result as string);
        setProcessedImage(null);
        setBoundingBox(null);
        setAppState(AppState.IDLE);
        setErrorMessage(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const processImage = async () => {
    if (!originalImage) return;

    try {
      setErrorMessage(null);
      setAppState(AppState.EDITING_IMAGE);
      
      // Step 1: Edit Image to add board with selected shape
      const editedImg = await editCatImage(originalImage, boardShape);
      setProcessedImage(editedImg);
      
      setAppState(AppState.DETECTING_BOARD);

      // Step 2: Detect board coordinates
      const box = await detectSignboard(editedImg);
      setBoundingBox(box);
      
      setAppState(AppState.READY);

    } catch (error: any) {
      console.error(error);
      setAppState(AppState.ERROR);
      setErrorMessage(error.message || "Something went wrong processing the image.");
    }
  };

  const reset = () => {
    setOriginalImage(null);
    setProcessedImage(null);
    setBoundingBox(null);
    setAppState(AppState.IDLE);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const shapes: { id: BoardShape; label: string; icon: string }[] = [
    { id: 'rectangle', label: 'Rectangle', icon: '▭' },
    { id: 'circle', label: 'Circle', icon: '○' },
    { id: 'cloud', label: 'Cloud', icon: '☁' },
  ];

  const fonts = [
    { name: 'Digital', value: 'Doto, monospace' },
    { name: 'Modern', value: 'Inter, sans-serif' },
    { name: 'Handwritten', value: 'Lobster, cursive' },
    { name: 'Code', value: 'Roboto Mono, monospace' },
  ];

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center p-4">
      <header className="w-full max-w-md mb-6 flex items-center justify-between">
         <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-cyan-400">
           NekoClock AI
         </h1>
         {appState === AppState.READY && (
           <button onClick={reset} className="text-sm text-slate-400 hover:text-white underline">
             New
           </button>
         )}
      </header>

      <main className="w-full max-w-md flex flex-col items-center gap-6">
        
        {/* Image Display Area */}
        <div className="relative w-full aspect-square bg-slate-800 rounded-2xl overflow-hidden shadow-2xl border border-slate-700 flex items-center justify-center group">
          
          {/* Empty State */}
          {!originalImage && !processedImage && (
             <div className="text-center p-6 text-slate-500">
               <div className="mb-4 text-4xl">🐱</div>
               <p>Upload a cat photo to start</p>
             </div>
          )}

          {/* Original Image (Preview before processing) */}
          {originalImage && !processedImage && (
            <img 
              src={originalImage} 
              alt="Original" 
              className={`w-full h-full object-cover transition-opacity duration-500 ${appState === AppState.EDITING_IMAGE ? 'opacity-50 blur-sm' : 'opacity-100'}`} 
            />
          )}

          {/* Processed Image with Clock */}
          {processedImage && (
            <>
              <img 
                src={processedImage} 
                alt="Processed" 
                className="w-full h-full object-contain bg-black" 
              />
              {boundingBox && <ClockOverlay box={boundingBox} style={clockStyle} />}
            </>
          )}

          {/* Loading Overlays */}
          {(appState === AppState.EDITING_IMAGE || appState === AppState.DETECTING_BOARD) && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm z-30">
              <Spinner />
              <p className="mt-4 text-indigo-300 font-semibold animate-pulse">
                {appState === AppState.EDITING_IMAGE ? 'Creating board...' : 'Syncing time...'}
              </p>
            </div>
          )}
        </div>

        {/* Error Message */}
        {appState === AppState.ERROR && (
          <div className="w-full bg-red-900/50 border border-red-500/50 text-red-200 p-3 rounded-lg text-sm text-center">
             {errorMessage}
             <button onClick={() => setAppState(AppState.IDLE)} className="block w-full mt-2 font-bold hover:underline">Try Again</button>
          </div>
        )}

        {/* Controls */}
        <div className="w-full flex flex-col gap-3">
          {!originalImage ? (
            <div className="relative">
              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
                id="file-upload"
              />
              <label 
                htmlFor="file-upload" 
                className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 px-6 rounded-xl cursor-pointer transition-all active:scale-95 shadow-lg shadow-indigo-900/20"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                Choose Cat Photo
              </label>
            </div>
          ) : (
             appState === AppState.IDLE && (
                <div className="flex flex-col gap-4 bg-slate-800/50 p-4 rounded-xl border border-slate-700">
                  <div className="flex flex-col gap-2">
                    <label className="text-sm text-slate-400 font-medium">Select Board Shape</label>
                    <div className="flex gap-2">
                      {shapes.map((s) => (
                        <button
                          key={s.id}
                          onClick={() => setBoardShape(s.id)}
                          className={`flex-1 py-2 px-3 rounded-lg flex items-center justify-center gap-2 transition-all ${
                            boardShape === s.id 
                            ? 'bg-indigo-600 text-white shadow-lg' 
                            : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                          }`}
                        >
                          <span className="text-lg">{s.icon}</span>
                          <span className="text-sm font-medium">{s.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <button 
                    onClick={processImage}
                    className="w-full bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-white font-bold py-3 px-6 rounded-xl transition-all active:scale-95 shadow-lg shadow-blue-900/20 flex items-center justify-center gap-2"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                    Transform & Sync
                  </button>
                </div>
             )
          )}
          
          {/* Post-Processing Customization */}
          {appState === AppState.READY && (
            <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 animate-fade-in-up">
              <h3 className="text-sm font-semibold text-slate-300 mb-3 uppercase tracking-wider">Clock Style</h3>
              <div className="flex flex-col gap-4">
                
                {/* Font Selector */}
                <div>
                  <label className="text-xs text-slate-400 mb-1.5 block">Font</label>
                  <div className="grid grid-cols-2 gap-2">
                    {fonts.map((f) => (
                      <button
                        key={f.name}
                        onClick={() => setClockStyle(prev => ({ ...prev, fontFamily: f.value }))}
                        className={`py-2 px-3 rounded-lg text-sm border transition-all ${
                          clockStyle.fontFamily === f.value
                          ? 'bg-indigo-600 border-indigo-500 text-white'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                        }`}
                        style={{ fontFamily: f.value }}
                      >
                        {f.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Color Picker */}
                <div>
                  <label className="text-xs text-slate-400 mb-1.5 block">Color</label>
                  <div className="flex items-center gap-3">
                    <input 
                      type="color" 
                      value={clockStyle.color}
                      onChange={(e) => setClockStyle(prev => ({ ...prev, color: e.target.value }))}
                      className="w-10 h-10 p-1 bg-slate-700 rounded cursor-pointer"
                    />
                    <span className="text-slate-300 font-mono text-sm">{clockStyle.color}</span>
                  </div>
                </div>

              </div>
            </div>
          )}

        </div>

        {/* Instructional / Helper Text */}
        <div className="text-xs text-slate-500 text-center max-w-xs leading-relaxed">
          <p>Powered by Gemini 2.5 Flash Image.</p>
          <p>The AI will edit paws naturally and detect the board position.</p>
        </div>
      </main>
    </div>
  );
};

export default App;