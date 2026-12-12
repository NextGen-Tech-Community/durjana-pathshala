'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Clock,
  Crown,
  Lock,
  Download,
  Heart,
  ListMusic,
  Repeat,
} from 'lucide-react';
import { useApp } from './AppProvider';
import { pickLang } from '@/lib/i18n';
import { formatDuration } from '@/lib/utils';

export interface AudioTrackItem {
  id: string;
  number: number;
  title: string;
  titleBn: string;
  description?: string | null;
  audioUrl: string;
  durationSeconds: number;
}

interface MediaAudioPlayerProps {
  kind: 'audiobook' | 'podcast';
  itemId: string;
  title: string;
  titleBn: string;
  subtitle: string;
  subtitleBn: string;
  description: string;
  descriptionBn: string;
  coverImage: string;
  accessType: 'FREE' | 'PREMIUM';
  hasAccess: boolean;
  isDownloadable?: boolean;
  initialFollowing?: boolean;
  tracks: AudioTrackItem[];
}

export function MediaAudioPlayer({
  kind,
  itemId,
  title,
  titleBn,
  subtitle,
  subtitleBn,
  description,
  descriptionBn,
  coverImage,
  accessType,
  hasAccess,
  isDownloadable = true,
  initialFollowing = false,
  tracks,
}: MediaAudioPlayerProps) {
  const { lang, t, user } = useApp();
  const audioRef = useRef<HTMLAudioElement>(null);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(tracks[0]?.durationSeconds || 0);
  const [speed, setSpeed] = useState(1);
  const [volume, setVolume] = useState(0.9);
  const [muted, setMuted] = useState(false);
  const [autoNext, setAutoNext] = useState(true);
  const [sleepMinutes, setSleepMinutes] = useState<number>(0);
  const [sleepRemaining, setSleepRemaining] = useState<number>(0);
  const [following, setFollowing] = useState(initialFollowing);

  const currentTrack = tracks[currentIdx];

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed, currentIdx]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = muted ? 0 : volume;
    }
  }, [volume, muted]);

  // Sleep Timer countdown
  useEffect(() => {
    if (sleepRemaining <= 0) return;
    const id = setInterval(() => {
      setSleepRemaining((prev) => {
        if (prev <= 1) {
          audioRef.current?.pause();
          setIsPlaying(false);
          setSleepMinutes(0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [sleepRemaining]);

  const setTimer = (mins: number) => {
    setSleepMinutes(mins);
    setSleepRemaining(mins * 60);
  };

  const togglePlay = () => {
    if (!hasAccess || !audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  const selectTrack = (idx: number) => {
    if (!hasAccess) return;
    setCurrentIdx(idx);
    setCurrentTime(0);
    setTimeout(() => {
      if (audioRef.current) {
        audioRef.current.playbackRate = speed;
        audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
      }
    }, 80);
  };

  const handleEnded = () => {
    if (autoNext && currentIdx < tracks.length - 1) {
      selectTrack(currentIdx + 1);
    } else {
      setIsPlaying(false);
    }
  };

  const saveProgress = (sec: number, dur: number) => {
    if (!user || !currentTrack) return;
    fetch('/api/v1/listening-progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...(kind === 'audiobook' ? { chapterId: currentTrack.id } : { episodeId: currentTrack.id }),
        currentSeconds: Math.floor(sec),
        durationSeconds: Math.max(1, Math.floor(dur)),
      }),
    }).catch(() => {});
  };

  const toggleFollow = async () => {
    if (kind !== 'podcast') return;
    if (!user) {
      window.location.href = '/login';
      return;
    }
    const res = await fetch('/api/v1/podcasts/follow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ podcastId: itemId }),
    });
    const data = await res.json();
    if (res.ok) setFollowing(Boolean(data.following));
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Main Player Console */}
      <div className="rounded-2xl bg-[#1E1915] text-[#FAF7F2] p-6 sm:p-10 shadow-xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Artwork */}
        <div className="lg:col-span-4 flex flex-col items-center">
          <img
            src={coverImage}
            alt={pickLang(lang, title, titleBn)}
            className="w-56 h-56 sm:w-64 sm:h-64 rounded-2xl object-cover shadow-2xl border border-white/10"
          />
        </div>

        {/* Controls & Track Info */}
        <div className="lg:col-span-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`px-3 py-1 rounded-md text-xs font-bold ${
                accessType === 'FREE' ? 'bg-[#1B4D3E] text-white' : 'bg-[#A67C2E] text-white'
              }`}
            >
              {accessType === 'FREE' ? t.sections.free : t.sections.premium} ·{' '}
              {kind === 'audiobook' ? t.nav.audiobooks : t.nav.podcasts}
            </span>
            {kind === 'podcast' && (
              <button
                type="button"
                onClick={toggleFollow}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  following
                    ? 'bg-[#174236] border-[#174236] text-white'
                    : 'border-white/20 text-white hover:bg-white/10'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${following ? 'fill-current' : ''}`} />
                {following ? t.audio.following : t.audio.follow}
              </button>
            )}
          </div>

          <div>
            <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-white">
              {pickLang(lang, title, titleBn)}
            </h1>
            <p className="text-sm text-[#CFC6BA] mt-1">
              {kind === 'audiobook' ? t.audio.narrator : t.audio.speaker}:{' '}
              <span className="text-[#F5D487] font-semibold">{pickLang(lang, subtitle, subtitleBn)}</span>
            </p>
            <p className="text-sm text-[#A89E92] mt-2 leading-relaxed">
              {pickLang(lang, description, descriptionBn)}
            </p>
          </div>

          {!hasAccess ? (
            <div className="rounded-xl bg-white/8 border border-white/15 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Lock className="w-5 h-5 text-[#F5D487] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-sm text-white">
                    {lang === 'bn' ? 'প্রিমিয়াম অডিও আনলক করুন' : 'Unlock Premium Audio'}
                  </p>
                  <p className="text-xs text-[#CFC6BA] mt-0.5">
                    {lang === 'bn'
                      ? 'মাসিক মাত্র ৳২০ সাবস্ক্রিপশনে সকল অডিওবুক ও পডকাস্ট শুনুন।'
                      : 'Activate the ৳20/month pass to listen to all chapters & episodes.'}
                  </p>
                </div>
              </div>
              <Link
                href="/pricing"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#174236] text-white text-xs font-bold hover:bg-[#103128] shrink-0"
              >
                <Crown className="w-4 h-4 text-[#F5D487]" />
                {lang === 'bn' ? '৳২০/মাস সাবস্ক্রাইব' : 'Subscribe ৳20/mo'}
              </Link>
            </div>
          ) : currentTrack ? (
            <div className="space-y-4 bg-white/5 rounded-xl p-5 border border-white/10">
              <audio
                ref={audioRef}
                src={currentTrack.audioUrl}
                onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || currentTrack.durationSeconds)}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                onPause={(e) => saveProgress(e.currentTarget.currentTime, e.currentTarget.duration)}
                onEnded={handleEnded}
              />

              <div className="flex items-center justify-between text-xs text-[#E5C17B] font-semibold">
                <span className="truncate">
                  {lang === 'bn' ? 'এখন চলছে:' : 'Now Playing:'}{' '}
                  {pickLang(lang, currentTrack.title, currentTrack.titleBn)}
                </span>
                {sleepRemaining > 0 && (
                  <span className="px-2 py-0.5 rounded bg-[#174236] text-white font-mono">
                    ⏱ {formatDuration(sleepRemaining)}
                  </span>
                )}
              </div>

              {/* Seek Bar */}
              <div className="space-y-1.5">
                <input
                  type="range"
                  min={0}
                  max={duration || 1}
                  value={currentTime}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setCurrentTime(val);
                    if (audioRef.current) audioRef.current.currentTime = val;
                  }}
                  className="w-full accent-[#E5C17B] cursor-pointer"
                />
                <div className="flex justify-between text-[11px] font-mono text-[#BFB5A8]">
                  <span>{formatDuration(currentTime)}</span>
                  <span>{formatDuration(duration)}</span>
                </div>
              </div>

              {/* Primary Playback Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (audioRef.current) audioRef.current.currentTime = Math.max(0, currentTime - 10);
                    }}
                    className="p-2 rounded-full hover:bg-white/10 text-white cursor-pointer"
                    title="-10s"
                  >
                    <SkipBack className="w-5 h-5" />
                  </button>

                  <button
                    type="button"
                    onClick={togglePlay}
                    className="w-12 h-12 rounded-full bg-[#174236] hover:bg-[#B2442C] text-white flex items-center justify-center shadow-lg cursor-pointer"
                    aria-label={isPlaying ? t.audio.pause : t.audio.play}
                  >
                    {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (audioRef.current) audioRef.current.currentTime = Math.min(duration, currentTime + 10);
                    }}
                    className="p-2 rounded-full hover:bg-white/10 text-white cursor-pointer"
                    title="+10s"
                  >
                    <SkipForward className="w-5 h-5" />
                  </button>
                </div>

                {/* Speed + Sleep Timer + AutoNext + Volume */}
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  {/* Speed */}
                  <select
                    value={speed}
                    onChange={(e) => setSpeed(Number(e.target.value))}
                    className="px-2.5 py-1.5 rounded-lg bg-[#2A241E] border border-white/15 text-white cursor-pointer"
                    title={t.audio.speed}
                  >
                    {[0.5, 0.75, 1, 1.25, 1.5, 2].map((sp) => (
                      <option key={sp} value={sp}>
                        {sp}x
                      </option>
                    ))}
                  </select>

                  {/* Sleep Timer */}
                  <div className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#2A241E] border border-white/15">
                    <Clock className="w-3.5 h-3.5 text-[#E5C17B]" />
                    <select
                      value={sleepMinutes}
                      onChange={(e) => setTimer(Number(e.target.value))}
                      className="bg-transparent text-white focus:outline-none cursor-pointer"
                      title={t.audio.sleepTimer}
                    >
                      <option value={0} className="text-black">{t.audio.sleepTimer}: {t.audio.off}</option>
                      {[5, 10, 15, 30, 45, 60].map((m) => (
                        <option key={m} value={m} className="text-black">
                          {m} {t.audio.minutes}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Auto Next */}
                  <button
                    type="button"
                    onClick={() => setAutoNext(!autoNext)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border cursor-pointer ${
                      autoNext ? 'bg-[#1B4D3E] border-[#1B4D3E] text-white' : 'border-white/15 text-[#BFB5A8]'
                    }`}
                  >
                    <Repeat className="w-3.5 h-3.5" />
                    {t.audio.autoNext}
                  </button>

                  {/* Volume */}
                  <div className="hidden sm:flex items-center gap-1.5">
                    <button type="button" onClick={() => setMuted(!muted)} className="cursor-pointer">
                      {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={muted ? 0 : volume}
                      onChange={(e) => {
                        setMuted(false);
                        setVolume(Number(e.target.value));
                      }}
                      className="w-16 accent-[#E5C17B]"
                    />
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Chapters / Episodes Queue */}
      <section className="paper-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ListMusic className="w-5 h-5 text-[#174236]" />
          <h2 className="font-editorial text-xl font-bold text-[#1E1915]">{t.audio.playlist}</h2>
        </div>
        <div className="divide-y divide-[#EFE8DC]">
          {tracks.map((tr, idx) => {
            const active = idx === currentIdx && hasAccess;
            return (
              <div
                key={tr.id}
                className={`py-3.5 px-3 rounded-lg flex items-center justify-between gap-4 transition-colors ${
                  active ? 'bg-[#F5EFE4]' : 'hover:bg-[#FAF7F2]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => selectTrack(idx)}
                  disabled={!hasAccess}
                  className="flex items-center gap-3.5 text-left flex-1 min-w-0 cursor-pointer disabled:cursor-not-allowed"
                >
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                      active ? 'bg-[#174236] text-white' : 'bg-[#EFE7DA] text-[#1E1915]'
                    }`}
                  >
                    {hasAccess ? (
                      active && isPlaying ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      )
                    ) : (
                      <Lock className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className={`font-semibold text-sm truncate ${active ? 'text-[#174236]' : 'text-[#1E1915]'}`}>
                      {pickLang(lang, tr.title, tr.titleBn)}
                    </p>
                    {tr.description && (
                      <p className="text-xs text-[#7D7267] truncate mt-0.5">{tr.description}</p>
                    )}
                  </div>
                </button>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs font-mono text-[#7D7267]">{formatDuration(tr.durationSeconds)}</span>
                  {hasAccess && isDownloadable && (
                    <a
                      href={tr.audioUrl}
                      download
                      className="p-2 rounded-lg border border-[#DDD3C4] text-[#5C534A] hover:text-[#1B4D3E] hover:bg-white"
                      title={lang === 'bn' ? 'অডিও ডাউনলোড' : 'Download Audio'}
                    >
                      <Download className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
