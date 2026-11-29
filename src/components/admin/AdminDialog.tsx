"use client";
import {useEffect,useRef,type ReactNode} from "react";
/** Native dialogs provide focus containment, Escape and focus restoration. */
export default function AdminDialog({title,onClose,children,wide=false,locked=false}:{title:string;onClose:()=>void;children:ReactNode;wide?:boolean;locked?:boolean}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const dialog=ref.current;dialog?.showModal();const overflow=document.body.style.overflow;document.body.style.overflow="hidden";return()=>{dialog?.close();document.body.style.overflow=overflow;};},[]);
 return <dialog ref={ref} className={`admin-dialog ${wide?"admin-dialog-wide":""}`} aria-label={title} onCancel={e=>{e.preventDefault();if(!locked)onClose();}}><header><h2>{title}</h2><button type="button" disabled={locked} aria-label="Close dialog" onClick={onClose}>✕</button></header>{children}</dialog>;
}
