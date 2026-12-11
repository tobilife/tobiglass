import { useState } from 'react'

import { Button } from 'tobiglass/react/button'
import { CoachMark } from 'tobiglass/react/coach-mark'

export default function Demo() {
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState(0)
  // 앵커는 선택자 대신 요소로 준다: 한 페이지에 데모가 여럿이어도 겹치지 않는다
  const [search, setSearch] = useState(null)
  const [create, setCreate] = useState(null)
  return (
    <div style={{ display: 'grid', gap: 20, justifyItems: 'start' }}>
      <div className="row">
        <Button className="btn" ref={setSearch}>
          Search
        </Button>
        <Button className="btn" ref={setCreate}>
          New file
        </Button>
      </div>
      <Button
        className="btn primary"
        onClick={() => {
          setStep(0)
          setOpen(true)
        }}
      >
        Take the tour
      </Button>
      <CoachMark
        open={open}
        onOpenChange={setOpen}
        step={step}
        onStepChange={setStep}
        steps={[
          { anchor: search, title: 'Search everything', text: 'Find files, people and settings from one box.' },
          { anchor: create, title: 'Start something new', text: 'Create a file from a template, or a blank page.' },
        ]}
      />
    </div>
  )
}
