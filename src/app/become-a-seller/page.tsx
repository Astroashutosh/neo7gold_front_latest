"use client";







import React, { useEffect, useMemo, useRef, useState } from "react";



import Link from "next/link";



import {



  ArrowLeft,



  BadgeCheck,



  Building2,



  Check,



  CheckCircle2,



  Clock3,



  FileCheck2,



  FileText,



  Landmark,



  LockKeyhole,



  Mail,



  MapPin,



  Phone,



  ShieldCheck,



  Store,



  UploadCloud,



  UserRound,



  X,



  AlertCircle,



  Sparkles,



} from "lucide-react";



import { getApi, postFormDataApi } from "@/lib/api";







type AppStatus = {



  id: number;



  business_name: string;



  status: "pending" | "approved" | "rejected";



  rejection_reason?: string | null;



  submitted_at?: string;



  reviewed_at?: string | null;



};







type SubmitResponse = {



  status?: boolean;



  success?: boolean;



  message?: string;



  data?: { id: number; status: string };



};







type FileKey =



  | "identity_document"



  | "address_proof"



  | "business_registration_document";







// Demo values are prefilled for UI preview/testing.



// Replace these values or clear the fields before submitting a real application.



const initial = {

  full_legal_name: "",

  email: "",

  mobile: "",

  identity_document_type: "passport",

  residential_address: "",

  business_name: "",

  business_type: "jewellery",

  business_registration_number: "",

  tax_id: "",

  account_holder: "",

  bank_name: "",

  account_number: "",

  ifsc_swift: "",

  store_name: "",

  product_details: "",

};







const inputClass =

  "mt-1.5 w-full rounded-lg border border-[#494238] bg-[#101113] px-3.5 py-2.5 text-[13px] text-[#f6f0e4] outline-none transition duration-200 placeholder:text-[#777064] hover:border-[#9b7b39] focus:border-[#e2c36b] focus:ring-2 focus:ring-[#d4af37]/15";







const labelClass =

  "block text-[10px] font-bold uppercase tracking-[.15em] text-[#c9bea8]";









const steps = [

  { number: "01", title: "Personal profile", subtitle: "Your identity & contact", icon: UserRound },

  { number: "02", title: "Business details", subtitle: "Business & storefront", icon: Building2 },

  { number: "03", title: "Verification", subtitle: "Banking & documents", icon: FileCheck2 },

];

function SectionHeading({



  number,



  icon,



  title,



  description,



}: {



  number: string;



  icon: React.ReactNode;



  title: string;



  description: string;



}) {



  return (



    <div className="mb-4 flex items-start gap-3">



      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#d4af37]/25 bg-[#d4af37]/[.08] text-[#e4c66b]">



        {icon}



      </div>



      <div className="min-w-0 flex-1">



        <div className="mb-1 flex items-center gap-2">



          <span className="text-[10px] font-bold tracking-[.18em] text-[#c49b38]">



            {number}



          </span>



          <span className="h-px w-8 bg-[#6c5527]" />



        </div>



        <h2 className="text-base font-semibold text-[#f4efe3] sm:text-lg">



          {title}



        </h2>



        <p className="mt-1 text-xs leading-5 text-[#928b7e]">



          {description}



        </p>



      </div>



    </div>



  );



}







export default function BecomeASellerPage() {



  const [form, setForm] = useState(initial);

  const [step, setStep] = useState(0);



  const [files, setFiles] = useState<Record<FileKey, File | null>>({



    identity_document: null,



    address_proof: null,



    business_registration_document: null,



  });



  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [filePreviews, setFilePreviews] = useState<Record<FileKey, string>>({
    identity_document: "",
    address_proof: "",
    business_registration_document: "",
  });
  const previewUrlsRef = useRef<Record<FileKey, string>>({
    identity_document: "",
    address_proof: "",
    business_registration_document: "",
  });

  useEffect(() => {
    return () => {
      Object.values(previewUrlsRef.current).forEach((url) => {
        if (url) URL.revokeObjectURL(url);
      });
    };
  }, []);

  const [application, setApplication] = useState<AppStatus | null>(null);



  const [loading, setLoading] = useState(false);



  const [success, setSuccess] = useState("");



  const [error, setError] = useState("");



  const [statusEmail, setStatusEmail] = useState("");

  const [statusLoading, setStatusLoading] = useState(false);

  const [statusError, setStatusError] = useState("");

  const [statusResult, setStatusResult] = useState<AppStatus | null>(null);







  const update = (key: keyof typeof initial, value: string) => {



    setForm((old) => ({ ...old, [key]: value }));



    if (error) setError("");



  };







  const requiredFileCount = 3;



  const uploadedFileCount = Object.values(files).filter(Boolean).length;



  const completion = useMemo(() => {



    const requiredValues = [



      form.full_legal_name,



      form.email,



      form.mobile,



      form.residential_address,



      form.business_name,



      form.account_holder,



      form.bank_name,



      form.account_number,



      form.ifsc_swift,



      form.store_name,



      form.product_details,



    ];



    const filled = requiredValues.filter((value) => value.trim()).length;



    return Math.round(



      ((filled + uploadedFileCount) /



        (requiredValues.length + requiredFileCount)) *



        100



    );



  }, [form, uploadedFileCount]);







  function handleFileChange(key: FileKey, file?: File) {
    setError("");
    setFieldErrors((old) => ({ ...old, [key]: "" }));

    if (!file) {
      const oldUrl = previewUrlsRef.current[key];
      if (oldUrl) URL.revokeObjectURL(oldUrl);
      previewUrlsRef.current[key] = "";
      setFilePreviews((old) => ({ ...old, [key]: "" }));
      setFiles((old) => ({ ...old, [key]: null }));
      return;
    }

    const allowedTypes = ["image/jpeg", "image/png", "application/pdf"];
    if (!allowedTypes.includes(file.type)) {
      setFieldErrors((old) => ({
        ...old,
        [key]: "Please upload a valid JPG, PNG or PDF file.",
      }));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFieldErrors((old) => ({
        ...old,
        [key]: "Each document must be 5 MB or smaller.",
      }));
      return;
    }

    const oldUrl = previewUrlsRef.current[key];
    if (oldUrl) URL.revokeObjectURL(oldUrl);

    const previewUrl = URL.createObjectURL(file);
    previewUrlsRef.current[key] = previewUrl;
    setFilePreviews((old) => ({ ...old, [key]: previewUrl }));
    setFiles((old) => ({ ...old, [key]: file }));
  }

  function FileUpload({



    fileKey,



    title,



    description,



  }: {



    fileKey: FileKey;



    title: string;



    description: string;



  }) {



    const file = files[fileKey];



    const inputId = `upload-${fileKey}`;







    return (



      <div className="rounded-2xl border border-[#393329] bg-[#0b0d10] p-4 transition hover:border-[#a8873d]/70">



        <div className="mb-3 flex items-start justify-between gap-3">



          <div>



            <p className="text-sm font-semibold text-[#eee7d8]">{title}</p>



            <p className="mt-1 text-[11px] leading-5 text-[#8f887c]">



              {description}



            </p>



          </div>



          <div className="rounded-lg bg-[#d4af37]/10 p-2 text-[#d9b957]">



            <FileText size={17} />



          </div>



        </div>







        <input



          id={inputId}



          type="file"



          accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"



          className="sr-only"



          onChange={(event) => {
            handleFileChange(fileKey, event.target.files?.[0]);
            event.currentTarget.value = "";
          }}



        />







        {file ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/[.06] p-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-300">
                <FileCheck2 size={17} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-emerald-100">{file.name}</p>
                <p className="mt-1 text-[10px] text-emerald-300/70">
                  {(file.size / (1024 * 1024)).toFixed(2)} MB · Ready to upload
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleFileChange(fileKey)}
                className="rounded-lg p-2 text-rose-400 transition hover:bg-white/5"
                aria-label={`Remove ${title}`}
              >
                <X size={16} />
              </button>
            </div>

            {file.type.startsWith("image/") && filePreviews[fileKey] && (
              <div className="rounded-xl border border-[#62502c] bg-[#101113] p-3">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#d9b95f]">Document preview</p>
                <img
                  src={filePreviews[fileKey]}
                  alt={`${title} preview`}
                  className="max-h-72 w-full rounded-lg object-contain"
                />
              </div>
            )}

            {file.type === "application/pdf" && filePreviews[fileKey] && (
              <div className="overflow-hidden rounded-xl border border-[#62502c] bg-[#101113]">
                <p className="border-b border-[#393329] px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-[#d9b95f]">PDF document preview</p>
                <iframe
                  src={filePreviews[fileKey]}
                  title={`${title} preview`}
                  className="h-72 w-full"
                />
              </div>
            )}
          </div>
        ) : (
          <label
            htmlFor={inputId}
            className="flex cursor-pointer items-center justify-center gap-3 rounded-xl border border-dashed border-[#62502c] bg-[#d4af37]/[.035] px-3 py-4 text-center transition hover:border-[#d4af37] hover:bg-[#d4af37]/[.08]"
          >
            <UploadCloud size={19} className="shrink-0 text-[#d8b957]" />
            <span className="text-xs font-semibold text-[#e3c875]">Choose document</span>
          </label>
        )}

        {fieldErrors[fileKey] && (
          <p className="mt-2 text-[11px] text-rose-400">{fieldErrors[fileKey]}</p>
        )}

        <p className="mt-2 text-[10px] text-[#746d61]">



          JPG, PNG or PDF · Maximum 5 MB



        </p>



      </div>



    );



  }







  function validateStep(currentStep: number) {
    const errors: Record<string, string> = {};

    const required = (key: string, value: string, label: string, min = 2) => {
      if (!value.trim()) errors[key] = `${label} is required.`;
      else if (value.trim().length < min) {
        errors[key] = `${label} must be at least ${min} characters.`;
      }
    };

    if (currentStep === 0) {
      required("full_legal_name", form.full_legal_name, "Full legal name");
      if (form.full_legal_name.trim() && !/^[a-zA-Z\s.'-]+$/.test(form.full_legal_name.trim())) {
        errors.full_legal_name = "Please enter a valid name using letters only.";
      }

      if (!form.email.trim()) errors.email = "Email address is required.";
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) {
        errors.email = "Please enter a valid email address.";
      }

      const mobile = form.mobile.replace(/\D/g, "");
      if (!mobile) errors.mobile = "Mobile number is required.";
      else if (!/^[6-9]\d{9}$/.test(mobile)) {
        errors.mobile = "Enter a valid 10-digit Indian mobile number.";
      }

      if (!form.identity_document_type) errors.identity_document_type = "Please select an identity document type.";
      required("residential_address", form.residential_address, "Residential address", 10);
    }

    if (currentStep === 1) {
      required("business_name", form.business_name, "Business name");
      if (!form.business_type) errors.business_type = "Please select a business type.";

      if (form.business_registration_number.trim() && form.business_registration_number.trim().length < 3) {
        errors.business_registration_number = "Registration number must contain at least 3 characters.";
      }
      if (form.tax_id.trim() && !/^[a-zA-Z0-9-]{5,20}$/.test(form.tax_id.trim())) {
        errors.tax_id = "Please enter a valid Tax ID (5–20 letters or numbers).";
      }

      required("store_name", form.store_name, "Store name");
      required("product_details", form.product_details, "Product details", 20);
      if (form.product_details.length > 5000) errors.product_details = "Maximum 5000 characters allowed.";
    }

    if (currentStep === 2) {
      required("account_holder", form.account_holder, "Account holder name");
      if (form.account_holder.trim() && !/^[a-zA-Z\s.'-]+$/.test(form.account_holder.trim())) {
        errors.account_holder = "Please enter a valid account holder name.";
      }
      required("bank_name", form.bank_name, "Bank name");

      const accountNumber = form.account_number.trim();
      if (!accountNumber) errors.account_number = "Account number is required.";
      else if (!/^[a-zA-Z0-9]{6,34}$/.test(accountNumber)) {
        errors.account_number = "Enter a valid account number or IBAN.";
      }

      const bankCode = form.ifsc_swift.trim().toUpperCase();
      if (!bankCode) errors.ifsc_swift = "IFSC / SWIFT code is required.";
      else if (!/^(?:[A-Z]{4}0[A-Z0-9]{6}|[A-Z0-9]{8}(?:[A-Z0-9]{3})?)$/.test(bankCode)) {
        errors.ifsc_swift = "Enter a valid IFSC or SWIFT code.";
      }

      const fileLabels: Record<FileKey, string> = {
        identity_document: "Identity document",
        address_proof: "Address proof",
        business_registration_document: "Business registration document",
      };
      (Object.keys(files) as FileKey[]).forEach((key) => {
        if (!files[key]) errors[key] = `${fileLabels[key]} is required.`;
      });
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      setError("Please correct the highlighted fields before continuing.");
      return false;
    }
    setError("");
    return true;
  }

  function goNext() {

    setError("");

    if (!validateStep(step)) return;

    setStep((current) => Math.min(current + 1, steps.length - 1));

    window.scrollTo({ top: 0, behavior: "smooth" });

  }



  function goBack() {

    setError("");

    setStep((current) => Math.max(current - 1, 0));

    window.scrollTo({ top: 0, behavior: "smooth" });

  }



  async function checkApplicationStatus(event: React.FormEvent) {

    event.preventDefault();

    setStatusError("");

    setStatusResult(null);



    const email = statusEmail.trim().toLowerCase();



    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {

      setStatusError("Please enter a valid application email address.");

      return;

    }



    setStatusLoading(true);



    try {

      const response = await getApi<{

        status?: boolean;

        success?: boolean;

        message?: string;

        data: AppStatus | null;

      }>(`/seller-applications/status?email=${encodeURIComponent(email)}`);



      if (response.status === false || response.success === false) {

        throw new Error(response.message || "Unable to check application status.");

      }



      if (!response.data) {

        setStatusError(response.message || "No seller application was found for this email address.");

        return;

      }



      setStatusResult(response.data);

    } catch (err) {

      setStatusError(

        err instanceof Error

          ? err.message

          : "Unable to check application status. Please try again."

      );

    } finally {

      setStatusLoading(false);

    }

  }



  async function submit(event: React.FormEvent) {



    event.preventDefault();



    setError("");

    setSuccess("");



    // Only the final step may submit the application.

    if (step < 2) {

      if (validateStep(step)) {

        setStep((current) => Math.min(current + 1, 2));

        window.scrollTo({ top: 0, behavior: "smooth" });

      }

      return;

    }



    if (!validateStep(0)) {

      setStep(0);

      return;

    }



    if (!validateStep(1)) {

      setStep(1);

      return;

    }



    if (!validateStep(2)) return;



    setLoading(true);







    try {



      const body = new FormData();







      Object.entries(form).forEach(([key, value]) => {



        body.append(key, value);



      });







      body.append("bank_info[account_holder]", form.account_holder);



      body.append("bank_info[bank_name]", form.bank_name);



      body.append("bank_info[account_number]", form.account_number);



      body.append("bank_info[ifsc_swift]", form.ifsc_swift);







      Object.entries(files).forEach(([key, file]) => {



        if (file) body.append(key, file);



      });







      const response = await postFormDataApi<SubmitResponse>(



        "/seller-applications",



        body



      );







      if (



        response.status === false ||



        response.success === false



      ) {



        throw new Error(



          response.message || "Unable to submit application."



        );



      }







      setSuccess(



        response.message ||



          "Your seller application has been submitted successfully."



      );







      if (response.data) {



        setApplication({



          id: response.data.id,



          business_name: form.business_name,



          status: "pending",



          submitted_at: new Date().toISOString(),



        });



      }



    } catch (err) {



      setError(



        err instanceof Error



          ? err.message



          : "Something went wrong. Please try again."



      );



    } finally {



      setLoading(false);



    }



  }







  const locked =



    application?.status === "pending" ||



    application?.status === "approved";







  const statusConfig = {



    pending: {



      icon: <Clock3 size={22} />,



      title: "Your application is under review",



      description:



        "Our verification team is carefully reviewing your business information and submitted documents. You will be notified once the review is complete.",



      className: "border-amber-500/25 bg-amber-500/[.07] text-amber-200",



      label: "Pending review",



    },



    approved: {



      icon: <BadgeCheck size={22} />,



      title: "Your seller application is approved",



      description:



        "Your seller profile has been created. Follow the password setup instructions shared by the platform to activate your seller account.",



      className:



        "border-emerald-500/25 bg-emerald-500/[.07] text-emerald-200",



      label: "Approved",



    },



    rejected: {



      icon: <AlertCircle size={22} />,



      title: "Your application needs an update",



      description:



        application?.rejection_reason ||



        "Please review the feedback and submit an updated application.",



      className: "border-rose-500/25 bg-rose-500/[.07] text-rose-200",



      label: "Action required",



    },



  };







  return (



    <main className="min-h-screen bg-[#090a0b] px-3 py-3 text-white sm:px-5 sm:py-5">



      <div className="pointer-events-none fixed inset-0 overflow-hidden">



        <div className="absolute -left-40 top-10 h-96 w-96 rounded-full bg-[#b88b2b]/[.07] blur-[120px]" />



        <div className="absolute -right-40 top-[35%] h-96 w-96 rounded-full bg-[#8c6a28]/[.06] blur-[130px]" />



      </div>







      <div className="relative mx-auto max-w-[1080px]">



        <Link



          href="/"



          className="mb-3 inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.12em] text-[#938a79] transition hover:text-[#e6c96e]"



        >



          <ArrowLeft size={15} />



          Back to marketplace



        </Link>







        <section className="relative mb-4 overflow-hidden rounded-[22px] border border-[#7e642e]/55 bg-[#111214] shadow-[0_18px_60px_rgba(0,0,0,.28)]">

          <div className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-[#f1dc9b] via-[#c49a3d] to-[#76551e]" />

          <div className="absolute -right-16 -top-24 h-64 w-64 rounded-full border border-[#d4af37]/10" />

          <div className="absolute -right-5 -top-12 h-44 w-44 rounded-full border border-[#d4af37]/10" />

          <div className="relative grid gap-5 px-5 py-5 sm:px-7 sm:py-6 md:grid-cols-[1fr_210px] md:items-center">

            <div>

              <div className="mb-3 inline-flex items-center gap-2 border-b border-[#b38b38]/45 pb-2 text-[9px] font-bold tracking-[.24em] text-[#d8b75e]">

                <Sparkles size={12} /> NEOS7 GOLD <span className="text-[#716247]">/</span> SELLER PRIVATE CLIENT PROGRAM

              </div>

              <h1 className="max-w-2xl font-serif text-[27px] font-medium leading-[1.08] tracking-[-.035em] text-[#f4eddf] sm:text-[34px]">

                Your craft deserves

                <span className="block italic text-[#d9b95f]">a distinguished stage.</span>

              </h1>

              <p className="mt-3 max-w-2xl text-[12px] leading-5 text-[#a69d8e] sm:text-[13px]">

                Join a curated jewellery marketplace built for exceptional makers, trusted businesses and timeless collections.

              </p>

              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[10px] font-medium tracking-wide text-[#c9c0b0]">

                <span className="inline-flex items-center gap-2"><ShieldCheck size={14} className="text-[#d9b95f]" /> VERIFIED PARTNERS</span>

                <span className="inline-flex items-center gap-2"><LockKeyhole size={13} className="text-[#d9b95f]" /> PRIVATE DOCUMENTS</span>

                <span className="inline-flex items-center gap-2"><BadgeCheck size={14} className="text-[#d9b95f]" /> SECURE REVIEW</span>

              </div>

            </div>

            <div className="hidden md:flex md:justify-end">

              <div className="relative flex h-[150px] w-[150px] flex-col items-center justify-center rounded-full border border-[#b38b38]/35 bg-[radial-gradient(circle_at_50%_35%,rgba(212,175,55,.12),rgba(212,175,55,.015)_68%)] text-center shadow-[inset_0_0_35px_rgba(212,175,55,.04)]">

                <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#d4af37]/35 bg-[#d4af37]/[.07] text-[#e2c36b]"><Store size={27} strokeWidth={1.25} /></div>

                <span className="font-serif text-xl tracking-[.16em] text-[#e5cc83]">N°07</span>

                <span className="mt-1 text-[8px] font-bold tracking-[.22em] text-[#a9976e]">ATELIER PARTNER</span>

              </div>

            </div>

          </div>

        </section>








        {application && (



          <section



            className={`mb-6 flex flex-col gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center ${statusConfig[application.status].className}`}



          >



            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-black/20">



              {statusConfig[application.status].icon}



            </div>



            <div className="min-w-0 flex-1">



              <div className="mb-1 flex flex-wrap items-center gap-2">



                <span className="text-[9px] font-bold tracking-[.16em] opacity-70">



                  APPLICATION #{application.id}



                </span>



                <span className="rounded-full border border-current/20 px-2 py-0.5 text-[9px] font-bold uppercase">



                  {statusConfig[application.status].label}



                </span>



              </div>



              <h2 className="text-base font-semibold">



                {statusConfig[application.status].title}



              </h2>



              <p className="mt-1 text-xs leading-6 opacity-80">



                {statusConfig[application.status].description}



              </p>



            </div>



          </section>



        )}







        {success && (



          <div className="mb-5 flex items-start gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/[.07] p-4 text-sm text-emerald-200">



            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />



            <p>{success}</p>



          </div>



        )}







        {error && (



          <div className="mb-5 flex items-start gap-3 rounded-xl border border-rose-500/25 bg-rose-500/[.07] p-4 text-sm text-rose-200">



            <AlertCircle size={18} className="mt-0.5 shrink-0" />



            <p>{error}</p>



          </div>



        )}

        {Object.entries(fieldErrors).some(([, message]) => Boolean(message)) && (
          <div className="mb-5 space-y-1 rounded-xl border border-rose-500/20 bg-rose-500/[.05] p-3">
            {Object.entries(fieldErrors).filter(([, message]) => Boolean(message)).map(([key, message]) => (
              <p key={key} className="text-[11px] text-rose-300">• {message}</p>
            ))}
          </div>
        )}







        {!locked && (



          <form onSubmit={submit} className="space-y-4">



            <div className="overflow-hidden rounded-[22px] border border-[#66512c]/65 bg-[linear-gradient(145deg,#171716_0%,#101214_48%,#131313_100%)] shadow-[0_22px_70px_rgba(0,0,0,.34)]">



              <div className="flex flex-col gap-3 border-b border-[#4b3d25] bg-[#171613]/75 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">



                <div>



                  <span className="text-[9px] font-bold tracking-[.24em] text-[#d0aa50]">

                    PARTNERSHIP APPLICATION <span className="text-[#716044]">/</span> SELLER ONBOARDING

                  </span>

                  <h2 className="mt-1 font-serif text-xl font-medium tracking-tight text-[#f3ead8]">

                    Create your seller profile

                  </h2>

                  <p className="mt-1 text-[11px] text-[#968d7e]">

                    A few details to introduce your business to NEOS7 Gold.

                  </p>



                </div>



                <div className="min-w-40 sm:w-48">



                  <div className="mb-2 flex justify-between text-[10px] text-[#aaa294]">



                    <span>Form completion</span>



                    <span className="font-semibold text-[#e0c36d]">



                      {completion}%



                    </span>



                  </div>



                  <div className="h-1.5 overflow-hidden rounded-full bg-[#302b23]">



                    <div



                      className="h-full rounded-full bg-gradient-to-r from-[#a77b25] to-[#ecd98c] transition-all"



                      style={{ width: `${completion}%` }}



                    />



                  </div>



                </div>



              </div>







              <div className="border-b border-[#403522] bg-[#0e1011]/75 px-4 py-3 sm:px-6">

                <div className="mb-3 flex h-[3px] overflow-hidden rounded-full bg-[#393126]">

                  <div

                    className="h-full rounded-full bg-gradient-to-r from-[#a77b25] to-[#ecd98c] transition-all duration-300"

                    style={{ width: `${((step + 1) / steps.length) * 100}%` }}

                  />

                </div>

                <div className="grid grid-cols-3 gap-2">

                  {steps.map((item, index) => {

                    const StepIcon = item.icon;

                    const active = index === step;

                    const complete = index < step;

                    return (

                      <button

                        key={item.number}

                        type="button"

                        onClick={() => {

                          if (index < step) {

                            setError("");

                            setStep(index);

                          }

                        }}

                        className={`group min-w-0 text-left ${index < step ? "cursor-pointer" : "cursor-default"}`}

                      >

                        <span className={`mb-1.5 flex h-8 w-8 items-center justify-center rounded-xl border transition-all ${

                          complete

                            ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"

                            : active

                              ? "border-[#d4af37]/60 bg-gradient-to-br from-[#d4af37]/20 to-[#d4af37]/[.04] text-[#f0d783] shadow-[0_0_18px_rgba(212,175,55,.08)]"

                              : "border-[#494238] bg-[#171717] text-[#777064]"

                        }`}>

                          {complete ? <Check size={16} /> : <StepIcon size={15} />}

                        </span>

                        <span className={`block text-[11px] font-semibold ${active ? "text-[#f0d783]" : "text-[#c4bdae]"}`}>

                          {item.title}

                        </span>

                        <span className="mt-1 block text-[9px] text-[#81796d]">

                          {item.subtitle}

                        </span>

                      </button>

                    );

                  })}

                </div>

              </div>



              <div className="space-y-4 p-4 sm:p-6">



                {step === 0 && (

                <section>



                  <SectionHeading



                    number="01"



                    icon={<UserRound size={20} />}



                    title="Personal information"



                    description="Tell us who will represent and manage this business."



                  />



                  <div className="grid gap-3.5 sm:grid-cols-2">



                    <label className={labelClass}>



                      Full legal name <span className="text-[#d4af37]">*</span>



                      <input



                        required



                        autoComplete="name"



                        value={form.full_legal_name}



                        onChange={(e) =>



                          update("full_legal_name", e.target.value)



                        }



                        className={inputClass}



                        placeholder="Enter your full legal name"



                      />



                    </label>



                    <label className={labelClass}>



                      Email address <span className="text-[#d4af37]">*</span>



                      <span className="relative block">



                        <Mail



                          size={15}



                          className="absolute left-4 top-1/2 -translate-y-1/2 text-[#817967]"



                        />



                        <input



                          type="email"



                          required



                          autoComplete="email"



                          value={form.email}



                          onChange={(e) => update("email", e.target.value)}



                          className={`${inputClass} pl-10`}



                          placeholder="name@business.com"



                        />



                      </span>



                    </label>



                    <label className={labelClass}>



                      Mobile number <span className="text-[#d4af37]">*</span>



                      <span className="relative block">



                        <Phone



                          size={15}



                          className="absolute left-4 top-1/2 -translate-y-1/2 text-[#817967]"



                        />



                        <input



                          required



                          type="tel"



                          autoComplete="tel"



                          value={form.mobile}



                          onChange={(e) => update("mobile", e.target.value)}



                          className={`${inputClass} pl-10`}



                          placeholder="Enter contact number"



                        />



                      </span>



                    </label>



                    <label className={labelClass}>



                      Identity document type{" "}



                      <span className="text-[#d4af37]">*</span>



                      <select



                        value={form.identity_document_type}



                        onChange={(e) =>



                          update("identity_document_type", e.target.value)



                        }



                        className={inputClass}



                      >



                        <option value="passport">Passport</option>



                        <option value="national_id">National ID</option>



                      </select>



                    </label>







                    <label className={`${labelClass} sm:col-span-2`}>



                      Residential address{" "}



                      <span className="text-[#d4af37]">*</span>



                      <span className="relative block">



                        <MapPin



                          size={15}



                          className="absolute left-4 top-4 text-[#817967]"



                        />



                        <textarea



                          required



                          rows={3}



                          autoComplete="street-address"



                          value={form.residential_address}



                          onChange={(e) =>



                            update("residential_address", e.target.value)



                          }



                          className={`${inputClass} resize-y pl-10`}



                          placeholder="Enter your complete residential address"



                        />



                      </span>



                    </label>







                  </div>



                </section>)}















                {step === 1 && (

                <section>



                  <SectionHeading



                    number="02"



                    icon={<Building2 size={20} />}



                    title="Business information"



                    description="Provide your registered business details and supporting documents."



                  />



                  <div className="grid gap-3.5 sm:grid-cols-2">



                    <label className={labelClass}>



                      Business name <span className="text-[#d4af37]">*</span>



                      <input



                        required



                        value={form.business_name}



                        onChange={(e) =>



                          update("business_name", e.target.value)



                        }



                        className={inputClass}



                        placeholder="Registered business name"



                      />



                    </label>



                    <label className={labelClass}>



                      Business type <span className="text-[#d4af37]">*</span>



                      <select



                        value={form.business_type}



                        onChange={(e) =>



                          update("business_type", e.target.value)



                        }



                        className={inputClass}



                      >



                        <option value="jewellery">Jewellery</option>



                        <option value="gold_precious_metals">



                          Gold &amp; precious metals



                        </option>



                        <option value="manufacturer">Manufacturer</option>



                        <option value="wholesaler">Wholesaler</option>



                        <option value="retailer">Retailer</option>



                        <option value="other">Other</option>



                      </select>



                    </label>



                    <label className={labelClass}>



                      Business registration number



                      <input



                        value={form.business_registration_number}



                        onChange={(e) =>



                          update("business_registration_number", e.target.value)



                        }



                        className={inputClass}



                        placeholder="Enter registration number"



                      />



                    </label>



                    <label className={labelClass}>



                      Tax ID / VAT number



                      <input



                        value={form.tax_id}



                        onChange={(e) => update("tax_id", e.target.value)}



                        className={inputClass}



                        placeholder="Enter tax identification number"



                      />



                    </label>







                  </div>



                </section>)}







                <div className="h-px bg-gradient-to-r from-transparent via-[#4c4028] to-transparent" />







                {step === 2 && (

                <section>



                  <SectionHeading



                    number="03"



                    icon={<Landmark size={20} />}



                    title="Banking information"



                    description="These details are collected for seller payout and account verification."



                  />



                  <div className="grid gap-3.5 sm:grid-cols-2">



                    <label className={labelClass}>



                      Account holder name{" "}



                      <span className="text-[#d4af37]">*</span>



                      <input



                        required



                        autoComplete="name"



                        value={form.account_holder}



                        onChange={(e) =>



                          update("account_holder", e.target.value)



                        }



                        className={inputClass}



                        placeholder="Name on bank account"



                      />



                    </label>



                    <label className={labelClass}>



                      Bank name <span className="text-[#d4af37]">*</span>



                      <input



                        required



                        value={form.bank_name}



                        onChange={(e) => update("bank_name", e.target.value)}



                        className={inputClass}



                        placeholder="Enter bank name"



                      />



                    </label>



                    <label className={labelClass}>



                      Account number / IBAN{" "}



                      <span className="text-[#d4af37]">*</span>



                      <input



                        required



                        value={form.account_number}



                        onChange={(e) =>



                          update("account_number", e.target.value)



                        }



                        className={inputClass}



                        placeholder="Enter account number or IBAN"



                      />



                    </label>



                    <label className={labelClass}>



                      IFSC / SWIFT <span className="text-[#d4af37]">*</span>



                      <input



                        required



                        value={form.ifsc_swift}



                        onChange={(e) => update("ifsc_swift", e.target.value)}



                        className={inputClass}



                        placeholder="Enter IFSC or SWIFT code"



                      />



                    </label>



                  </div>



                </section>)}



                {step === 2 && (

                  <section>

                    <SectionHeading

                      number="03B"

                      icon={<FileCheck2 size={20} />}

                      title="Verification documents"

                      description="Upload the documents required to verify your identity, address and registered business."

                    />

                    <div className="grid gap-4 sm:grid-cols-2">

                      <FileUpload

                        fileKey="identity_document"

                        title="Identity document"

                        description="Upload a clear copy of your selected identity document."

                      />

                      <FileUpload

                        fileKey="address_proof"

                        title="Address proof"

                        description="Upload a recent document that verifies your residential address."

                      />

                      <div className="sm:col-span-2">

                        <FileUpload

                          fileKey="business_registration_document"

                          title="Business registration document"

                          description="Upload your business registration certificate or supporting proof."

                        />

                      </div>

                    </div>

                  </section>

                )}







                <div className="h-px bg-gradient-to-r from-transparent via-[#4c4028] to-transparent" />







                {step === 1 && (

                <section>



                  <SectionHeading



                    number="04"



                    icon={<Store size={20} />}



                    title="Store information"



                    description="Introduce your storefront and the products you plan to offer."



                  />



                  <div className="grid gap-3.5 sm:grid-cols-2">



                    <label className={`${labelClass} sm:col-span-2`}>



                      Store name <span className="text-[#d4af37]">*</span>



                      <input



                        required



                        value={form.store_name}



                        onChange={(e) => update("store_name", e.target.value)}



                        className={inputClass}



                        placeholder="Name customers will see on the marketplace"



                      />



                    </label>



                    <label className={`${labelClass} sm:col-span-2`}>



                      Products and business description{" "}



                      <span className="text-[#d4af37]">*</span>



                      <textarea



                        required



                        rows={5}



                        maxLength={5000}



                        value={form.product_details}



                        onChange={(e) =>



                          update("product_details", e.target.value)



                        }



                        className={`${inputClass} resize-y`}



                        placeholder="Describe your products, craftsmanship, materials, collections and business experience..."



                      />



                      <span className="mt-1 block text-right text-[10px] font-normal normal-case tracking-normal text-[#746d61]">



                        {form.product_details.length}/5000 characters



                      </span>



                    </label>



                  </div>



                </section>)}



              </div>







              <div className="border-t border-[#302b23] bg-[#0d1012] px-4 py-3 sm:px-5">



                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">



                  <div className="max-w-xl">



                    <p className="flex items-center gap-2 text-xs font-semibold text-[#d8cdaF]">



                      <ShieldCheck size={16} className="text-[#d4af37]" />



                      Your information is submitted securely.



                    </p>



                    <p className="mt-1 pl-6 text-[10px] leading-5 text-[#81796d]">



                      Verification documents are provided for authorized



                      administrative review. Please ensure all information is



                      accurate before submitting.



                    </p>



                  </div>



                  {step > 0 && (

                    <button

                      type="button"

                      onClick={goBack}

                      disabled={loading}

                      className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-[#66532f] bg-[#171613] px-5 py-2.5 text-[11px] font-bold tracking-wide text-[#e8dfcc] transition hover:border-[#d4af37] hover:bg-[#211d14] hover:text-[#f0d783] disabled:opacity-50"

                    >

                      <ArrowLeft size={15} />

                      Back

                    </button>

                  )}



                  {step < 2 ? (

                    <button

                      type="button"

                      onClick={(event) => {

                        event.preventDefault();

                        event.stopPropagation();

                        goNext();

                      }}

                      className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-[#f0d98b]/40 bg-[linear-gradient(110deg,#f0d98b_0%,#d4af37_48%,#a77b25_100%)] px-6 py-2.5 text-[11px] font-extrabold uppercase tracking-[.14em] text-[#17130a] shadow-[0_8px_24px_rgba(180,139,43,.2)] transition hover:-translate-y-0.5 hover:brightness-110"

                    >

                      Continue

                      <ArrowLeft size={15} className="rotate-180" />

                    </button>

                  ) : (

                    <button

                      type="submit"

                      disabled={loading}

                      className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-[#f0d98b]/40 bg-[linear-gradient(110deg,#f0d98b_0%,#d4af37_48%,#a77b25_100%)] px-6 py-2.5 text-[11px] font-extrabold uppercase tracking-[.14em] text-[#17130a] shadow-[0_8px_24px_rgba(180,139,43,.2)] transition hover:-translate-y-0.5 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"

                    >

                      {loading ? (

                        <>

                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#17130a]/30 border-t-[#17130a]" />

                          Submitting application

                        </>

                      ) : (

                        <>

                          Submit seller application

                          <Check size={16} />

                        </>

                      )}

                    </button>

                  )}



                </div>



              </div>



            </div>



          </form>



        )}




        <section className="mb-4 mt-4 overflow-hidden rounded-2xl border border-[#554526]/65 bg-gradient-to-br from-[#171713] via-[#111315] to-[#0d1013] p-4 sm:p-5">

          <div className="mb-3 flex items-center gap-3">

            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d4af37]/25 bg-[#d4af37]/[.08] text-[#e4c66b]">

              <FileCheck2 size={18} />

            </div>

            <div className="min-w-0 flex-1">

              <p className="text-[9px] font-bold tracking-[.2em] text-[#c6a34a]">

                APPLICATION TRACKING

              </p>

              <h2 className="mt-0.5 text-sm font-semibold text-[#f2ecdf]">

                Already applied? Check your status

              </h2>

            </div>

          </div>



          <form onSubmit={checkApplicationStatus} className="flex flex-col gap-2 sm:flex-row">

            <input

              type="email"

              value={statusEmail}

              onChange={(event) => {

                setStatusEmail(event.target.value);

                setStatusError("");

                setStatusResult(null);

              }}

              placeholder="Enter the email used in your application"

              autoComplete="email"

              className="min-h-11 min-w-0 flex-1 rounded-lg border border-[#34302a] bg-[#0b0d10] px-3.5 py-2.5 text-[13px] text-[#f4efe3] outline-none transition placeholder:text-[#716b60] hover:border-[#75613a] focus:border-[#d4af37] focus:ring-2 focus:ring-[#d4af37]/10"

              required

            />

            <button

              type="submit"

              disabled={statusLoading}

              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-[#b68b35]/70 bg-[#d4af37]/[.08] px-5 py-2.5 text-xs font-bold text-[#e5c76b] transition hover:bg-[#d4af37]/[.15] disabled:cursor-not-allowed disabled:opacity-60"

            >

              {statusLoading ? (

                <>

                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#e5c76b]/30 border-t-[#e5c76b]" />

                  Checking...

                </>

              ) : (

                <>

                  <Clock3 size={14} />

                  Check Status

                </>

              )}

            </button>

          </form>



          {statusError && (

            <p className="mt-3 flex items-start gap-2 text-xs text-rose-300">

              <AlertCircle size={15} className="mt-0.5 shrink-0" />

              {statusError}

            </p>

          )}



          {statusResult && (

            <div className={`mt-3 rounded-xl border p-3 ${

              statusResult.status === "approved"

                ? "border-emerald-500/25 bg-emerald-500/[.06] text-emerald-200"

                : statusResult.status === "rejected"

                  ? "border-rose-500/25 bg-rose-500/[.06] text-rose-200"

                  : "border-amber-500/25 bg-amber-500/[.06] text-amber-200"

            }`}>

              <div className="flex flex-wrap items-center justify-between gap-2">

                <div>

                  <p className="text-[9px] font-bold tracking-[.16em] opacity-70">

                    APPLICATION #{statusResult.id}

                  </p>

                  <p className="mt-1 text-sm font-semibold">{statusResult.business_name}</p>

                </div>

                <span className="rounded-full border border-current/25 px-3 py-1 text-[9px] font-bold uppercase tracking-wider">

                  {statusResult.status}

                </span>

              </div>

              <p className="mt-2 text-xs leading-5 opacity-85">

                {statusResult.status === "pending"

                  ? "Your application is under review. We will update its status after verification."

                  : statusResult.status === "approved"

                    ? "Your seller application has been approved."

                    : statusResult.rejection_reason || "Your application needs an update. Please review the feedback."}

              </p>

              {statusResult.submitted_at && (

                <p className="mt-2 text-[10px] opacity-65">

                  Submitted: {new Date(statusResult.submitted_at).toLocaleString()}

                </p>

              )}

            </div>

          )}

        </section>





        <div className="mt-7 flex flex-col items-center justify-between gap-3 border-t border-[#2e2921] pt-6 text-center sm:flex-row sm:text-left">



          <p className="text-[11px] text-[#81796d]">



            Already an approved seller?{" "}



            <Link



              href="/login/seller"



              className="font-semibold text-[#dfc36e] transition hover:text-[#f2df9c]"



            >



              Go to Seller Login



            </Link>



          </p>



          <p className="flex items-center gap-2 text-[10px] text-[#716a5e]">



            <LockKeyhole size={12} />



            NEOS7 GOLD · Secure Seller Onboarding



          </p>



        </div>



      </div>



    </main>



  );



}
