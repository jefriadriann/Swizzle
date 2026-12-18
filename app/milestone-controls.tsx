'use client'

import {useState} from 'react'
import {Check, Circle, Play} from 'lucide-react'
import type {Item} from './data'

const options = [
  {label:'Not started', icon:Circle},
  {label:'In progress', icon:Play},
  {label:'Complete', icon:Check},
] as const

type Changes = Pick<Partial<Item>, 'status' | 'outcome'>

export function MilestoneControls({item, save}:{item:Item; save:(changes:Changes)=>Promise<void>}) {
  const [draft,setDraft]=useState<string|null>(null)
  const [saving,setSaving]=useState(false)
  const [message,setMessage]=useState('')
  const notes=draft ?? item.outcome ?? ''
  const changed=notes.trim()!==(item.outcome??'')

  async function commit(changes:Changes) {
    setSaving(true)
    setMessage('')
    try {
      await save(changes)
      if(changes.outcome!==undefined)setDraft(null)
      setMessage('Saved')
    } catch (error) {
      setMessage(error instanceof Error?error.message:'Could not save. Try again.')
    } finally {
      setSaving(false)
    }
  }

  return <>
    <div className="milestone-status" role="group" aria-label={'Status for '+item.title}>
      <span className="track-column-label">Status</span>
      <div className="status-choices">
        {options.map(({label,icon:Icon},index)=><button key={label} type="button" data-stage={index} aria-pressed={item.status===label} disabled={saving} onClick={()=>{if(item.status!==label)void commit({status:label})}}>
          <Icon size={14} aria-hidden="true"/>{label}
        </button>)}
      </div>
    </div>
    <div className="milestone-outcome">
      <label><span className="track-column-label">Outcome &amp; notes</span><textarea aria-label={'Outcome and notes for '+item.title} value={notes} disabled={saving} placeholder="Results, blockers, or deadline updates…" onChange={event=>{setDraft(event.target.value);setMessage('')}} rows={3}/></label>
      <div className="note-actions"><span role="status">{saving?'Saving…':message}</span><button type="button" disabled={saving||!changed} onClick={()=>void commit({outcome:notes.trim()})}>Save note</button></div>
    </div>
  </>
}
