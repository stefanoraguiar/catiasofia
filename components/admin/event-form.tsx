"use client"

import { useActionState, useDeferredValue, useMemo, useState } from "react"
import { saveEvent } from "@/app/actions/admin"
import { EventPreviewDrawer, EventPreviewFrame } from "@/components/admin/event-preview"
import { SaveStatus } from "@/components/admin/save-status"
import { previewEventFromForm } from "@/lib/preview-event"
import { copy, eventFormats, eventStatuses, eventTypes, registrationModes } from "@/lib/copy"
import { limits } from "@/lib/limits"
import { prepareImageFile } from "@/lib/prepare-image"
import { slugify, slugifyDraft } from "@/lib/slug"
import type {
  ActionState,
  EventFormValues,
  Facilitator,
  GalleryItem,
  ProgrammeItem,
  Testimonial,
} from "@/lib/types"

type Row<T> = T & { key: string }

export function EventForm({
  originalSlug,
  fileSha,
  initial,
  savedKey = "",
  writeMode,
  priceWarning = false,
}: {
  originalSlug: string | null
  fileSha: string
  initial: EventFormValues
  savedKey?: string
  writeMode: "local" | "github"
  priceWarning?: boolean
}) {
  const [state, action, pending] = useActionState(saveEvent, {} as ActionState)
  const [values, setValues] = useState(initial)
  const [slugTouched, setSlugTouched] = useState(Boolean(originalSlug))
  const [programme, setProgramme] = useState<Row<ProgrammeItem>[]>(() => withKeys(initial.programme, "p"))
  const [facilitators, setFacilitators] = useState<Row<Facilitator>[]>(() => withKeys(initial.facilitators, "f"))
  const [gallery, setGallery] = useState<Row<GalleryItem>[]>(() => withKeys(initial.gallery, "g"))
  const [testimonials, setTestimonials] = useState<Row<Testimonial>[]>(() => withKeys(initial.testimonials, "t"))
  const [staged, setStaged] = useState<Record<string, { file: File; preview: string }>>({})
  const slugReady = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(values.slug)
  const [previewOpen, setPreviewOpen] = useState(false)
  const previewEvent = useMemo(() => previewEventFromForm({
    values: {
      ...values,
      heroImageUrl: staged.heroImageFile?.preview || values.heroImageUrl,
      photo2Url: staged.photo2ImageFile?.preview || values.photo2Url,
      photo3Url: staged.photo3ImageFile?.preview || values.photo3Url,
      venuePhoto1Url: staged.venue1ImageFile?.preview || values.venuePhoto1Url,
      venuePhoto2Url: staged.venue2ImageFile?.preview || values.venuePhoto2Url,
      ogImageUrl: staged.ogImageFile?.preview || values.ogImageUrl,
    },
    programme,
    facilitators: facilitators.map((item) => ({ ...item, photoUrl: staged[item.key]?.preview || item.photoUrl })),
    gallery: gallery.map((item) => ({ ...item, url: staged[item.key]?.preview || item.url })),
    testimonials,
  }), [values, staged, programme, facilitators, gallery, testimonials])
  const deferredPreview = useDeferredValue(previewEvent)

  function set<K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }))
  }

  function stageFile(key: string, file: File) {
    const preview = URL.createObjectURL(file)
    setStaged((current) => {
      const previous = current[key]
      if (previous) URL.revokeObjectURL(previous.preview)
      return { ...current, [key]: { file, preview } }
    })
  }

  function clearStaged(key: string) {
    setStaged((current) => {
      const previous = current[key]
      if (!previous) return current
      URL.revokeObjectURL(previous.preview)
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  return (
    <div className="xl:grid xl:grid-cols-[minmax(0,1.05fr)_minmax(22rem,0.95fr)] xl:items-start xl:gap-8">
    <form
      action={(formData) => {
        formData.set("slug", slugify(String(formData.get("slug") ?? values.slug)))
        for (const key of ["heroImageFile", "photo2ImageFile", "photo3ImageFile", "venue1ImageFile", "venue2ImageFile", "ogImageFile"]) {
          const item = staged[key]
          if (item) formData.set(key, item.file)
        }
        gallery.forEach((item, index) => {
          const file = staged[item.key]
          if (file) formData.set(`galleryFile.${index}`, file.file)
        })
        facilitators.forEach((item, index) => {
          const file = staged[item.key]
          if (file) formData.set(`facilitatorFile.${index}`, file.file)
        })
        return action(formData)
      }}
      className="space-y-8 pb-24"
    >
      <input type="hidden" name="originalSlug" value={originalSlug ?? ""} />
      <input type="hidden" name="fileSha" value={fileSha} />
      {savedKey && !state.error && !(state.fieldErrors && Object.keys(state.fieldErrors).length > 0) ? (
        <SaveStatus savedKey={savedKey} writeMode={writeMode} />
      ) : null}
      {priceWarning ? <p className="rounded-2xl border border-line bg-card px-4 py-3 text-sm" role="status">{copy.admin.stripePriceMismatch}</p> : null}
      {state.error ? <p className="rounded-2xl bg-blush/40 px-4 py-3 text-sm" role="alert">{state.error}</p> : null}
      {state.fieldErrors && Object.keys(state.fieldErrors).length > 0 ? (
        <div className="rounded-2xl bg-blush/40 px-4 py-3 text-sm" role="alert">
          <p>{copy.admin.fix}</p>
          <ul className="mt-2 list-disc pl-5">
            {Object.entries(state.fieldErrors).map(([key, message]) => (
              <li key={key}>{message}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <Section title={copy.admin.sections.identity}>
        <TextField
          name="title"
          {...copy.admin.fields.title}
          maxLength={limits.title}
          required
          value={values.title}
          error={state.fieldErrors?.title}
          onChange={(title) => {
            set("title", title)
            if (!slugTouched) set("slug", slugifyDraft(title))
          }}
        />
        <TextField
          name="slug"
          {...copy.admin.fields.slug}
          maxLength={limits.slug}
          required
          value={values.slug}
          error={state.fieldErrors?.slug}
          onChange={(slug) => {
            setSlugTouched(true)
            set("slug", slugifyDraft(slug))
          }}
          onBlur={(slug) => set("slug", slugify(slug))}
        />
        <TextField name="subtitle" {...copy.admin.fields.subtitle} maxLength={limits.subtitle} value={values.subtitle} onChange={(value) => set("subtitle", value)} />
        <div className="grid gap-4 md:grid-cols-2">
          <SelectField name="type" {...copy.admin.fields.type} value={values.type} onChange={(value) => set("type", value as EventFormValues["type"])} options={eventTypes.map((item) => [item, copy.types[item]])} />
          <SelectField name="status" {...copy.admin.fields.status} value={values.status} onChange={(value) => set("status", value as EventFormValues["status"])} options={eventStatuses.map((item) => [item, copy.status[item]])} />
        </div>
        <TextField name="statusNote" {...copy.admin.fields.statusNote} maxLength={limits.statusNote} value={values.statusNote} onChange={(value) => set("statusNote", value)} />
        <CheckField name="isExample" {...copy.admin.fields.isExample} checked={values.isExample} onChange={(checked) => set("isExample", checked)} />
      </Section>

      <Section title={copy.admin.sections.when}>
        <div className="grid gap-4 md:grid-cols-2">
          <TextField name="startAt" {...copy.admin.fields.startAt} type="datetime-local" required value={values.startAt} error={state.fieldErrors?.startAt} onChange={(value) => set("startAt", value)} />
          <TextField name="endAt" {...copy.admin.fields.endAt} type="datetime-local" value={values.endAt} error={state.fieldErrors?.endAt} onChange={(value) => set("endAt", value)} />
        </div>
        <CheckField name="allDay" {...copy.admin.fields.allDay} checked={values.allDay} onChange={(checked) => set("allDay", checked)} />
      </Section>

      <Section title={copy.admin.sections.where}>
        <SelectField name="format" {...copy.admin.fields.format} value={values.format} onChange={(value) => set("format", value as EventFormValues["format"])} options={eventFormats.map((item) => [item, copy.formats[item]])} />
        <TextField name="venueName" {...copy.admin.fields.venueName} maxLength={limits.venueName} value={values.venueName} onChange={(value) => set("venueName", value)} />
        <TextField name="venueAddress" {...copy.admin.fields.venueAddress} maxLength={limits.venueAddress} value={values.venueAddress} onChange={(value) => set("venueAddress", value)} />
        <TextField name="venueCity" {...copy.admin.fields.venueCity} maxLength={limits.venueCity} value={values.venueCity} error={state.fieldErrors?.venueCity} onChange={(value) => set("venueCity", value)} />
        <ImageField name="venuePhoto1Url" {...copy.admin.fields.venuePhoto1Url} maxLength={limits.photoUrl} enabled={slugReady} value={values.venuePhoto1Url} preview={staged.venue1ImageFile?.preview} error={state.fieldErrors?.venuePhoto1Url} onChange={(value) => set("venuePhoto1Url", value)} onFile={(file) => stageFile("venue1ImageFile", file)} onRemove={() => { clearStaged("venue1ImageFile"); set("venuePhoto1Url", ""); set("venuePhoto1Alt", "") }} />
        <TextField name="venuePhoto1Alt" {...copy.admin.fields.venuePhoto1Alt} maxLength={limits.photoAlt} value={values.venuePhoto1Alt} error={state.fieldErrors?.venuePhoto1Alt} onChange={(value) => set("venuePhoto1Alt", value)} />
        <ImageField name="venuePhoto2Url" {...copy.admin.fields.venuePhoto2Url} maxLength={limits.photoUrl} enabled={slugReady} value={values.venuePhoto2Url} preview={staged.venue2ImageFile?.preview} error={state.fieldErrors?.venuePhoto2Url} onChange={(value) => set("venuePhoto2Url", value)} onFile={(file) => stageFile("venue2ImageFile", file)} onRemove={() => { clearStaged("venue2ImageFile"); set("venuePhoto2Url", ""); set("venuePhoto2Alt", "") }} />
        <TextField name="venuePhoto2Alt" {...copy.admin.fields.venuePhoto2Alt} maxLength={limits.photoAlt} value={values.venuePhoto2Alt} error={state.fieldErrors?.venuePhoto2Alt} onChange={(value) => set("venuePhoto2Alt", value)} />
        <TextField name="onlineLink" {...copy.admin.fields.onlineLink} maxLength={limits.onlineLink} type="url" value={values.onlineLink} error={state.fieldErrors?.onlineLink} onChange={(value) => set("onlineLink", value)} />
      </Section>

      <Section title={copy.admin.sections.hero}>
        <div id="imagens" className="space-y-4">
          {slugReady ? null : <p className="text-sm text-muted">{copy.admin.uploadNeedsSlug}</p>}
          <ImageField name="heroImageUrl" {...copy.admin.fields.heroImageUrl} maxLength={limits.heroImageUrl} required enabled={slugReady} value={values.heroImageUrl} preview={staged.heroImageFile?.preview} error={state.fieldErrors?.heroImageUrl} onChange={(value) => set("heroImageUrl", value)} onFile={(file) => stageFile("heroImageFile", file)} />
          <TextField name="heroImageAlt" {...copy.admin.fields.heroImageAlt} maxLength={limits.heroImageAlt} required value={values.heroImageAlt} error={state.fieldErrors?.heroImageAlt} onChange={(value) => set("heroImageAlt", value)} />
          <ImageField name="photo2Url" {...copy.admin.fields.photo2Url} maxLength={limits.photoUrl} enabled={slugReady} value={values.photo2Url} preview={staged.photo2ImageFile?.preview} error={state.fieldErrors?.photo2Url} onChange={(value) => set("photo2Url", value)} onFile={(file) => stageFile("photo2ImageFile", file)} onRemove={() => { clearStaged("photo2ImageFile"); set("photo2Url", ""); set("photo2Alt", ""); set("photo2Caption", "") }} />
          <TextField name="photo2Alt" {...copy.admin.fields.photo2Alt} maxLength={limits.photoAlt} value={values.photo2Alt} error={state.fieldErrors?.photo2Alt} onChange={(value) => set("photo2Alt", value)} />
          <TextField name="photo2Caption" {...copy.admin.fields.photo2Caption} maxLength={limits.photoCaption} value={values.photo2Caption} onChange={(value) => set("photo2Caption", value)} />
          <ImageField name="photo3Url" {...copy.admin.fields.photo3Url} maxLength={limits.photoUrl} enabled={slugReady} value={values.photo3Url} preview={staged.photo3ImageFile?.preview} error={state.fieldErrors?.photo3Url} onChange={(value) => set("photo3Url", value)} onFile={(file) => stageFile("photo3ImageFile", file)} onRemove={() => { clearStaged("photo3ImageFile"); set("photo3Url", ""); set("photo3Alt", ""); set("photo3Caption", "") }} />
          <TextField name="photo3Alt" {...copy.admin.fields.photo3Alt} maxLength={limits.photoAlt} value={values.photo3Alt} error={state.fieldErrors?.photo3Alt} onChange={(value) => set("photo3Alt", value)} />
          <TextField name="photo3Caption" {...copy.admin.fields.photo3Caption} maxLength={limits.photoCaption} value={values.photo3Caption} onChange={(value) => set("photo3Caption", value)} />
        </div>
      </Section>

      <Section title={copy.admin.sections.pitch}>
        <TextField name="shortPitch" {...copy.admin.fields.shortPitch} maxLength={limits.shortPitch} multiline value={values.shortPitch} error={state.fieldErrors?.shortPitch} onChange={(value) => set("shortPitch", value)} />
      </Section>

      <Section title={copy.admin.sections.about}>
        <TextField name="about" {...copy.admin.fields.about} maxLength={limits.about} multiline value={values.about} onChange={(value) => set("about", value)} />
        <TextField name="youtubeUrl" {...copy.admin.fields.youtubeUrl} maxLength={limits.youtubeUrl} type="url" value={values.youtubeUrl} error={state.fieldErrors?.youtubeUrl} onChange={(value) => set("youtubeUrl", value)} />
      </Section>

      <Section title={copy.admin.sections.programme}>
        {programme.map((item, index) => (
          <fieldset key={item.key} className="space-y-3 rounded-2xl border border-line bg-white p-4">
            <legend className="px-1 text-sm">{index + 1}</legend>
            <TextField name={`programme.${index}.time`} {...copy.admin.fields.programmeTime} maxLength={limits.programmeTime} value={item.time} onChange={(time) => updateRow(setProgramme, index, { time })} />
            <TextField name={`programme.${index}.title`} {...copy.admin.fields.programmeTitle} maxLength={limits.programmeTitle} value={item.title} onChange={(title) => updateRow(setProgramme, index, { title })} />
            <TextField name={`programme.${index}.description`} {...copy.admin.fields.programmeDescription} maxLength={limits.programmeDescription} multiline value={item.description} onChange={(description) => updateRow(setProgramme, index, { description })} />
            <button type="button" className="text-sm underline" onClick={() => removeRow(setProgramme, index)}>{copy.admin.remove}</button>
          </fieldset>
        ))}
        <button type="button" className="btn btn-ghost" disabled={programme.length >= limits.programmeMax} onClick={() => addRow(setProgramme, { time: "", title: "", description: "" }, "p")}>
          {copy.admin.addProgramme}
        </button>
      </Section>

      <Section title={copy.admin.sections.bring}>
        <TextField name="whatToBring" {...copy.admin.fields.whatToBring} maxLength={limits.whatToBring} multiline value={values.whatToBring} onChange={(value) => set("whatToBring", value)} />
      </Section>

      <Section title={copy.admin.sections.people}>
        {facilitators.map((item, index) => (
          <fieldset key={item.key} className="space-y-3 rounded-2xl border border-line bg-white p-4">
            <legend className="px-1 text-sm">{index + 1}</legend>
            <TextField name={`facilitators.${index}.name`} {...copy.admin.fields.facilitatorName} maxLength={limits.facilitatorName} value={item.name} onChange={(name) => updateRow(setFacilitators, index, { name })} />
            <ImageField name={`facilitators.${index}.photoUrl`} {...copy.admin.fields.facilitatorPhoto} maxLength={limits.facilitatorPhoto} enabled={slugReady} value={item.photoUrl} preview={staged[item.key]?.preview} onChange={(photoUrl) => updateRow(setFacilitators, index, { photoUrl })} onFile={(file) => stageFile(item.key, file)} />
            <TextField name={`facilitators.${index}.bio`} {...copy.admin.fields.facilitatorBio} multiline value={item.bio} onChange={(bio) => updateRow(setFacilitators, index, { bio })} />
            <button type="button" className="text-sm underline" onClick={() => removeRow(setFacilitators, index)}>{copy.admin.remove}</button>
          </fieldset>
        ))}
        <button type="button" className="btn btn-ghost" disabled={facilitators.length >= limits.facilitatorMax} onClick={() => addRow(setFacilitators, { name: "", photoUrl: "", bio: "" }, "f")}>
          {copy.admin.addFacilitator}
        </button>
      </Section>

      <Section title={copy.admin.sections.price}>
        <TextField name="priceLabel" {...copy.admin.fields.priceLabel} maxLength={limits.priceLabel} value={values.priceLabel} onChange={(value) => set("priceLabel", value)} />
        <TextField name="priceDetails" {...copy.admin.fields.priceDetails} maxLength={limits.priceDetails} multiline value={values.priceDetails} onChange={(value) => set("priceDetails", value)} />
        <div className="grid gap-4 md:grid-cols-3">
          <TextField name="priceAmount" {...copy.admin.fields.priceAmount} inputMode="decimal" value={values.priceAmount} error={state.fieldErrors?.priceAmount} onChange={(value) => set("priceAmount", value)} />
          <TextField name="donationMin" {...copy.admin.fields.donationMin} inputMode="decimal" value={values.donationMin} error={state.fieldErrors?.donationMin} onChange={(value) => set("donationMin", value)} />
          <TextField name="donationMax" {...copy.admin.fields.donationMax} inputMode="decimal" value={values.donationMax} error={state.fieldErrors?.donationMax} onChange={(value) => set("donationMax", value)} />
        </div>
      </Section>

      <Section title={copy.admin.sections.cta}>
        <TextField name="ctaLabel" {...copy.admin.fields.ctaLabel} maxLength={limits.ctaLabel} value={values.ctaLabel} onChange={(value) => set("ctaLabel", value)} />
        <SelectField name="registrationMode" {...copy.admin.fields.registrationMode} value={values.registrationMode} onChange={(value) => set("registrationMode", value as EventFormValues["registrationMode"])} options={registrationModes.map((item) => [item, copy.modes[item]])} />
        {values.registrationMode === "paid" ? (
          <TextField name="stripePriceId" {...copy.admin.fields.stripePriceId} maxLength={limits.stripePriceId} value={values.stripePriceId} error={state.fieldErrors?.stripePriceId} onChange={(value) => set("stripePriceId", value)} />
        ) : null}
        <TextField name="externalUrl" {...copy.admin.fields.externalUrl} maxLength={limits.externalUrl} type="url" value={values.externalUrl} error={state.fieldErrors?.externalUrl} onChange={(value) => set("externalUrl", value)} />
      </Section>

      <Section title={copy.admin.sections.capacity}>
        <TextField name="capacity" {...copy.admin.fields.capacity} inputMode="numeric" value={values.capacity} error={state.fieldErrors?.capacity} onChange={(value) => set("capacity", value)} />
      </Section>

      <Section title={copy.admin.sections.memory}>
        <p className="text-sm text-muted">{copy.admin.fields.galleryUrl.help}</p>
        {gallery.map((item, index) => (
          <fieldset key={item.key} className="space-y-3 rounded-2xl border border-line bg-white p-4">
            <legend className="px-1 text-sm">{index + 1}</legend>
            <ImageField name={`gallery.${index}.url`} {...copy.admin.fields.galleryUrl} maxLength={limits.galleryUrl} enabled={slugReady} value={item.url} preview={staged[item.key]?.preview} onChange={(url) => updateRow(setGallery, index, { url })} onFile={(file) => stageFile(item.key, file)} />
            <TextField name={`gallery.${index}.alt`} {...copy.admin.fields.galleryAlt} maxLength={limits.galleryAlt} value={item.alt} onChange={(alt) => updateRow(setGallery, index, { alt })} />
            <button type="button" className="text-sm underline" onClick={() => removeRow(setGallery, index)}>{copy.admin.remove}</button>
          </fieldset>
        ))}
        <button type="button" className="btn btn-ghost" disabled={gallery.length >= limits.galleryMax} onClick={() => addRow(setGallery, { url: "", alt: "" }, "g")}>
          {copy.admin.addGallery}
        </button>
        {testimonials.map((item, index) => (
          <fieldset key={item.key} className="space-y-3 rounded-2xl border border-line bg-white p-4">
            <legend className="px-1 text-sm">{copy.admin.fields.testimonialQuote.label} {index + 1}</legend>
            <TextField name={`testimonials.${index}.quote`} {...copy.admin.fields.testimonialQuote} maxLength={limits.testimonialQuote} multiline value={item.quote} onChange={(quote) => updateRow(setTestimonials, index, { quote })} />
            <TextField name={`testimonials.${index}.author`} {...copy.admin.fields.testimonialAuthor} maxLength={limits.testimonialAuthor} value={item.author} onChange={(author) => updateRow(setTestimonials, index, { author })} />
            <TextField name={`testimonials.${index}.detail`} {...copy.admin.fields.testimonialDetail} maxLength={limits.testimonialDetail} value={item.detail} onChange={(detail) => updateRow(setTestimonials, index, { detail })} />
            <button type="button" className="text-sm underline" onClick={() => removeRow(setTestimonials, index)}>{copy.admin.remove}</button>
          </fieldset>
        ))}
        <button type="button" className="btn btn-ghost" disabled={testimonials.length >= limits.testimonialMax} onClick={() => addRow(setTestimonials, { quote: "", author: "", detail: "" }, "t")}>
          {copy.admin.addTestimonial}
        </button>
      </Section>

      <Section title={copy.admin.sections.seo}>
        <TextField name="seoTitle" {...copy.admin.fields.seoTitle} maxLength={limits.seoTitle} value={values.seoTitle} onChange={(value) => set("seoTitle", value)} />
        <TextField name="seoDescription" {...copy.admin.fields.seoDescription} maxLength={limits.seoDescription} multiline value={values.seoDescription} onChange={(value) => set("seoDescription", value)} />
        <ImageField name="ogImageUrl" {...copy.admin.fields.ogImageUrl} maxLength={limits.ogImageUrl} enabled={slugReady} value={values.ogImageUrl} preview={staged.ogImageFile?.preview} error={state.fieldErrors?.ogImageUrl} onChange={(value) => set("ogImageUrl", value)} onFile={(file) => stageFile("ogImageFile", file)} />
      </Section>

      <div className="sticky bottom-3 z-20 flex flex-wrap gap-3">
        <div className="xl:hidden">
          <button type="button" className="btn btn-ghost" onClick={() => setPreviewOpen(true)}>{copy.admin.preview}</button>
        </div>
        <button className="btn w-full shadow-lg md:w-auto" type="submit" disabled={pending} aria-busy={pending}>
          {pending ? copy.admin.saving : copy.admin.save}
        </button>
      </div>
    </form>
    <div className="sticky top-4 hidden xl:block">
      <EventPreviewFrame event={deferredPreview} />
    </div>
    {previewOpen ? <EventPreviewDrawer event={deferredPreview} onClose={() => setPreviewOpen(false)} /> : null}
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 rounded-3xl border border-line bg-card p-5 md:p-6">
      <h2 className="font-serif text-3xl">{title}</h2>
      {children}
    </section>
  )
}

function TextField({
  name,
  label,
  help,
  value,
  onChange,
  maxLength,
  error,
  multiline = false,
  type = "text",
  required = false,
  inputMode,
  onBlur,
}: {
  name: string
  label: string
  help: string
  value: string
  onChange: (value: string) => void
  onBlur?: (value: string) => void
  maxLength?: number
  error?: string
  multiline?: boolean
  type?: string
  required?: boolean
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"]
}) {
  const id = name.replaceAll(".", "-")
  const described = `${id}-help`
  const shared = {
    id,
    name,
    value,
    required,
    maxLength,
    "aria-describedby": described,
    "aria-invalid": error ? true : undefined,
    className: "field mt-2",
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(event.target.value),
    onBlur: onBlur ? (event: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => onBlur(event.target.value) : undefined,
  }
  return (
    <label className="block text-sm" htmlFor={id}>
      <span className="flex items-baseline justify-between gap-3">
        <span>{label}</span>
        {maxLength ? <span className="text-xs text-muted">{value.length}/{maxLength}</span> : null}
      </span>
      <span id={described} className="mt-1 block text-muted">{help}</span>
      {multiline ? <textarea {...shared} /> : <input {...shared} type={type} inputMode={inputMode} />}
      {error ? <span className="mt-1 block" role="alert">{error}</span> : null}
    </label>
  )
}

function SelectField({
  name,
  label,
  help,
  value,
  onChange,
  options,
}: {
  name: string
  label: string
  help: string
  value: string
  onChange: (value: string) => void
  options: [string, string][]
}) {
  const id = name
  return (
    <label className="block text-sm" htmlFor={id}>
      {label}
      <span className="mt-1 block text-muted">{help}</span>
      <select id={id} name={name} value={value} className="field mt-2" onChange={(event) => onChange(event.target.value)}>
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>{optionLabel}</option>
        ))}
      </select>
    </label>
  )
}

function CheckField({
  name,
  label,
  help,
  checked,
  onChange,
}: {
  name: string
  label: string
  help: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label className="flex items-start gap-3 text-sm">
      <input
        className="mt-1 h-4 w-4"
        type="checkbox"
        name={name}
        value="true"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>
        <span className="block">{label}</span>
        <span className="text-muted">{help}</span>
      </span>
    </label>
  )
}

function ImageField({
  name,
  label,
  help,
  value,
  preview,
  enabled,
  onChange,
  onFile,
  onRemove,
  maxLength,
  required = false,
  error,
}: {
  name: string
  label: string
  help: string
  value: string
  preview?: string
  enabled: boolean
  onChange: (value: string) => void
  onFile: (file: File) => void
  onRemove?: () => void
  maxLength: number
  required?: boolean
  error?: string
}) {
  const [busy, setBusy] = useState(false)
  const [uploadError, setUploadError] = useState("")
  const id = name.replaceAll(".", "-")
  const shown = preview || value

  async function choose(file: File) {
    setBusy(true)
    setUploadError("")
    try {
      onFile(await prepareImageFile(file))
    } catch {
      setUploadError(copy.admin.uploadTooBig)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="text-sm">
      <TextField name={name} label={label} help={`${help} ${copy.admin.uploadHelp}`} maxLength={maxLength} required={required && !preview} value={value} error={error || uploadError} onChange={onChange} />
      <label className={`mt-2 inline-flex items-center gap-2 text-sm underline ${enabled ? "cursor-pointer" : "cursor-not-allowed opacity-60"}`} htmlFor={`${id}-file`}>
        {busy ? copy.admin.uploading : copy.admin.upload}
        <input
          id={`${id}-file`}
          className="sr-only"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          disabled={!enabled || busy}
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ""
            if (file) void choose(file)
          }}
        />
      </label>
      {shown ? (
        // blob: previews are local and short-lived; next/image does not accept them.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={shown} alt="" className="mt-3 h-28 w-44 rounded-xl object-cover" />
      ) : null}
      {onRemove && (value || preview) ? (
        <button type="button" className="mt-2 block text-sm underline" onClick={onRemove}>
          {copy.admin.fields.removePhoto}
        </button>
      ) : null}
    </div>
  )
}

function withKeys<T>(items: T[], prefix: string): Row<T>[] {
  return items.map((item, index) => ({ ...item, key: `${prefix}-${index}` }))
}

function updateRow<T>(setRows: React.Dispatch<React.SetStateAction<Row<T>[]>>, index: number, patch: Partial<T>) {
  setRows((rows) => rows.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row)))
}

function removeRow<T>(setRows: React.Dispatch<React.SetStateAction<Row<T>[]>>, index: number) {
  setRows((rows) => rows.filter((_, rowIndex) => rowIndex !== index))
}

function addRow<T>(setRows: React.Dispatch<React.SetStateAction<Row<T>[]>>, item: T, prefix: string) {
  setRows((rows) => [...rows, { ...item, key: `${prefix}-${rows.length}-${itemKey()}` }])
}

function itemKey() {
  return Math.random().toString(36).slice(2, 8)
}
