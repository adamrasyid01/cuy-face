
"use client"
import React, { useEffect, useMemo, useRef, useState } from 'react'
import Webcam from 'react-webcam'
import { FiBookOpen, FiCamera, FiRefreshCw } from 'react-icons/fi'
import { anylizeAction } from '@/action/analyzeAction'

const usePortrait = () => {
  const [isPortrait, setIsPotrait] = useState(false)

  useEffect(() => {
    const screenMedia = window.matchMedia("(orientation: portrait)")


    const onChange = () => setIsPotrait(screenMedia.matches)

    onChange()
    screenMedia.addEventListener?.("change", onChange);
    return () => screenMedia.removeEventListener?.("change", onChange)
  }, [])

  return isPortrait
}

const cleanUpHTML = (html) => String(html ?? "").replace(/\bundefined\b\s*$/i, "").replace(/<\/section>\s*undefined\s*$/i, "</section>")

const Camera = () => {
  const webcamRef = useRef(null);
  const resultRef = useRef(null);
  const canvasRef = useRef(null);
  const ridRef = useRef("");
  const ridInputRef = useRef(null);

  const [state, formAction] = React.useActionState(anylizeAction, {
    ok: false,
    html: "",
    rid: ""
  })

  const [photoDataUrl, setPhotoDataUrl] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("")

  const [typedHtml, setTypedHtml] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  const [responseHtml, setResponseHtml] = useState("");

  const isPortrait = usePortrait();


  const videoConstraints = useMemo(() => ({
    facingMode: "user",
    width: { ideal: isPortrait ? 720 : 1280 },
    height: { ideal: isPortrait ? 1280 : 720 },
    frameRate: { ideal: 30, max: 60 }
  }), [isPortrait])

  function capturePhoto() {
    setErrorMessage("")
     
    const video = webcamRef.current?.video
    const canvas = canvasRef.current

    console.log({ video, canvas })

    if (!video || !canvas || !video.width) {
      setErrorMessage("Kamera belum siap, coba ditunggu")
    }

    const vw = video.videoWidth, vh = video.videoHeight
    const targetW = isPortrait ? 720 : 1280;
    const targetH = isPortrait ? 1280 : 720;
    const srcAspect = vw / vh, dataAspect = targetW / targetH
    let sx = 0, sy = 0, sw = vw, sh = vh

    if (srcAspect > dataAspect) {
      sh = vh
      sw = Math.round(vh * dataAspect);
      sx = Math.round((vw - sw) / 2)
    } else {
      sw = vw;
      sh = Math.round(vw / dataAspect)
      sy = Math.round((vh - sh) / 2)
    }

    canvas.width = targetW
    canvas.height = targetH

    const context = canvas.getContext("2d");

    context.drawImage(video, sx, sy, sw, sh, 0, 0, targetW, targetH)

    const result = canvas.toDataURL("image/jpeg", 0.9)
    console.log(result)
    return setPhotoDataUrl(result)
  }

  function retake (){
    setPhotoDataUrl("")
    setResponseHtml("")
    setTypedHtml("");
    setIsTyping(false);
    setIsLoading(false);
    setErrorMessage("")
    window?.scrollTo({top: 0 , behavior:"smooth"})
  }

  function onSubmit(e){
    if(!photoDataUrl) {
      e.preventDefault()
      setErrorMessage("Belum Ada Foto. Ambil Foto Dulu")
    }
    const rid = `${Date.now()}-${Math.random().toString(36).slice(2,8)}`
    ridRef.current = rid
    if(ridInputRef.current){
      ridInputRef.current.value = rid
    }
    setIsLoading(true)
    setTypedHtml("")
    setIsTyping(true)
    setErrorMessage("")
  }

  useEffect(() => {
    if(!state.ok || String(state?.rid ?? "") !== String(ridRef.current) ) return;
    const raw = typeof state.html === "string" ? state.html : "";

    setIsLoading(false)
    if(!raw.trim()){
      setResponseHtml("");
      setTypedHtml("");
      setIsTyping(false);
      return;
    }
    setResponseHtml(raw)
    resultRef.current.scrollIntoView({behaviour : "smooth", block : "start"})

    const parts = raw.split(/(?=<section)/g).filter(Boolean)

    let i = 0; 
    setTypedHtml("")
    setIsTyping(true)

    const step = () => {
      if(i >= parts.length){
        setIsTyping(false)
        return;
      }
      const chunk = String(parts[i++] ?? "")
      if(!chunk) {setTimeout(step, 0)
        return;
      }
      setTypedHtml(prev => String(prev ?? "") + chunk)
      setTimeout(step,160);
    }
    step()

  }, [state])

  const htmlToRender = cleanUpHTML(typedHtml || (isTyping ? "" : responseHtml || ""))
  return (
    <div>
      <div className='relative w-full rounded-2xl overflow-hidden bg-black'>
        <Webcam audio={false} className={`w-full ${isPortrait ? "aspect-[9/16]" : "aspect-video"} object-cover`} mirrored screenshotFormat='image/jpeg' screenshotQuality={0.9} videoConstraints={videoConstraints} ref={webcamRef} />

        {photoDataUrl && (<img src={photoDataUrl} alt='capture' className='absolute inset-0 w-full h-full objject-cover'/>)}

        <div className='absolute bottom-2 left-1/3 flex items-center gap-3'>
          {!photoDataUrl ? (
            <button onClick={capturePhoto} className='flex items-center justify-center shadow w-14 h-8 rounded-full bg-white text-gray-900' title='Ambil Foto'><FiCamera className='w-6 h-6'/></button>
          ) : (
            <button onClick={retake} className='flex items-center justify-center shadow w-14 h-8 rounded-full bg-white text-gray-900' title='Retake Foto'><FiRefreshCw className='w-6 h-6'/></button>
          )}

          <form action={formAction} onSubmit={onSubmit}>
            <input type='hidden' name='image' value={photoDataUrl}></input>
            <input ref={ridInputRef} type='hidden' name='rid' defaultValue={""}></input>

            <button type='submit' disabled={!photoDataUrl || isLoading} className={`px-4 h-14 rounded-xl text-white shadow transition ${!photoDataUrl || isLoading ? "bg-gray-400" : "bg-emerald-700 hover:bg-emerald-800"}`} title='Analisis dan Ramalan'>
              {isLoading ? "Memproses" : "Ramalkan"}
            </button>
          </form>
        </div>
        {errorMessage && (<p className='text-red-500'>{errorMessage}</p>)}
        <canvas ref={canvasRef} className='hidden' />
      </div>


            <section ref={resultRef} className="w-full">
        <div className="bg-gray-800 p-6 mt-8 rounded-xl shadow-2xl border border-gray-700">
          <div className="flex items-center gap-2 mb-3 text-xl text-yellow-400">
            <FiBookOpen /> Hasil Ramalan
          </div>

          {/* indikator loading mengetik */}
          {isTyping && !typedHtml && (
            <div className="flex items-center gap-1 text-sm text-gray-400 mb-4">
              <span className="w-2 h-2 rounded-full bg-gray-400 animate-pulse" />
              <span className="w-2 h-2 rounded-full bg-gray-400 animate-pulse [animation-delay:.15s]" />
              <span className="w-2 h-2 rounded-full bg-gray-400 animate-pulse [animation-delay:.3s]" />
            </div>
          )}

          {/* hasil analisis */}
          {htmlToRender.trim() ? (
            <div
              className="text-base leading-6 [&_section]:mt-3 [&_h2]:text-lg [&_h2]:font-bold text-gray-100"
              dangerouslySetInnerHTML={{ __html: htmlToRender }}
            />
          ) : (
            <div className="bg-gray-700 p-4 rounded-lg text-center">
              <p className="font-semibold text-white">
                Ambil Foto Kamu lalu Tekan <span className="text-yellow-400">Ramalkan!</span> Agar Kamu tau kondisi kamu terkini
              </p>
            </div>
          )}
        </div>
      </section>

    </div>
  )
}

export default Camera
