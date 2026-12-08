'use client';

import { Loader2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/arc/button/button';
import { fitCrop } from '@/lib/token-check/preview';
import type { FindingPreview as Preview } from '@/lib/token-check/types';

/** 缩略图固定尺寸（CSS 像素）：所有缩略图同宽同高，列表对齐 */
const THUMB = { width: 168, height: 128 };

/** 同一屏、同一设计稿版本只请求一次；失败的请求不留缓存，下次展开重试 */
const imageRequests = new Map<string, Promise<string>>();

function requestScreen(preview: Preview): Promise<string> {
  const key = `${preview.fileKey}|${preview.screenId}|${preview.version ?? ''}`;
  let request = imageRequests.get(key);
  if (!request) {
    const params = new URLSearchParams({ fileKey: preview.fileKey, id: preview.screenId });
    if (preview.version) params.set('v', preview.version);
    request = fetch(`/api/token-check/preview?${params}`)
      .then((res) => res.json())
      .then((body: { ok: boolean; url?: string; error?: { message: string } }) => {
        if (!body.ok || !body.url) throw new Error(body.error?.message ?? '配图加载失败');
        return preloadImage(body.url);
      });
    imageRequests.set(key, request);
    request.catch(() => imageRequests.delete(key));
  }
  return request;
}

/** 接口只返回图片地址，图片本身还要下载；下载并解码完再显示，加载态一直保持到这一步，避免先出现空白 */
function preloadImage(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(url);
    img.onerror = () => reject(new Error('配图下载失败'));
    img.src = url;
  });
}

type State = { status: 'idle' | 'loading' } | { status: 'ready'; url: string } | { status: 'error'; message: string };

function useScreenImage(preview: Preview, active: boolean): State {
  const [state, setState] = useState<State>({ status: 'idle' });
  // 只在第一次展开时发起请求；展开状态之后再变化也不重复请求，也不丢弃已发出的结果
  const started = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    if (!active || started.current) return;
    started.current = true;
    setState({ status: 'loading' });
    requestScreen(preview).then(
      (url) => mounted.current && setState({ status: 'ready', url }),
      (error: unknown) => {
        started.current = false;
        if (mounted.current) setState({ status: 'error', message: error instanceof Error ? error.message : '配图加载失败' });
      },
    );
  }, [active, preview]);
  return state;
}

/**
 * 发现所在位置的局部图：整屏渲染图按图层坐标裁出四周 60px，红框标出图层。
 * 只在所属分组展开（active）后才请求；点击看整屏大图。
 */
export function FindingPreview({ preview, label, active }: { preview: Preview; label: string; active: boolean }) {
  const state = useScreenImage(preview, active);
  const [open, setOpen] = useState(false);
  const crop = fitCrop(preview, THUMB.width / THUMB.height);
  // 裁剪区域已按缩略图比例扩展；屏幕太窄或太矮取不满时，图在框里居中，空白用底色
  const scale = Math.min(THUMB.width / crop.width, THUMB.height / crop.height, 2);
  const size = THUMB;
  const offset = { x: (THUMB.width - crop.width * scale) / 2, y: (THUMB.height - crop.height * scale) / 2 };

  if (state.status === 'error') {
    return (
      <span className="tc-preview tc-preview--empty" style={size} title={state.message}>
        配图加载失败
      </span>
    );
  }
  if (state.status !== 'ready') {
    return (
      <span className="tc-preview tc-preview--loading" style={size} role="status">
        <Loader2 aria-hidden className="tc-preview-spinner" strokeWidth={1.5} />
        配图加载中
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        className="tc-preview"
        style={size}
        onClick={() => setOpen(true)}
        aria-label={`查看「${label}」在整屏中的位置`}
      >
        <img
          src={state.url}
          alt=""
          draggable={false}
          style={{
            width: preview.screen.width * scale,
            height: preview.screen.height * scale,
            left: offset.x - crop.x * scale,
            top: offset.y - crop.y * scale,
          }}
        />
        <span className="tc-preview-mark" style={markStyle(preview, { x: crop.x - offset.x / scale, y: crop.y - offset.y / scale }, scale)} />
      </button>
      {open ? <ScreenDialog url={state.url} preview={preview} label={label} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function markStyle(preview: Preview, origin: { x: number; y: number }, scale: number) {
  const { box } = preview;
  return {
    left: (box.x - origin.x) * scale,
    top: (box.y - origin.y) * scale,
    width: Math.max(box.width * scale, 2),
    height: Math.max(box.height * scale, 2),
  };
}

/** 整屏大图：宽度适配窗口，打开时滚到图层所在位置 */
function ScreenDialog({ url, preview, label, onClose }: { url: string; preview: Preview; label: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const mark = useRef<HTMLSpanElement>(null);
  const scale = Math.min(1, 480 / preview.screen.width);

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    node.showModal();
    mark.current?.scrollIntoView({ block: 'center' });
    return () => node.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="tc-arc tc-screen-dialog"
      aria-label={`「${label}」在整屏中的位置`}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="tc-screen-dialog-head">
        <span className="tc-screen-dialog-title">{label}</span>
        <Button type="button" variant="ghost" size="sm" onClick={onClose} aria-label="关闭">
          <X aria-hidden className="size-4" strokeWidth={1.5} />
        </Button>
      </div>
      <div className="tc-screen-dialog-body">
        <div className="tc-screen-frame" style={{ width: preview.screen.width * scale, height: preview.screen.height * scale }}>
          <img src={url} alt="" draggable={false} />
          <span ref={mark} className="tc-preview-mark" style={markStyle(preview, { x: 0, y: 0 }, scale)} />
        </div>
      </div>
    </dialog>
  );
}
