"use client";



import React, { useEffect, useRef, useState } from "react";

import Link from "next/link";

import {

  ArrowLeft,

  ArrowRight,

  Building2,

  Check,

  CheckCircle2,

  Clock3,

  FileCheck2,

  FileText,

  LockKeyhole,

  Mail,

  ShieldCheck,

  UploadCloud,

  X,

  AlertCircle,
  Eye,
  EyeOff,
} from "lucide-react";

import { postFormDataApi, postApi } from "@/lib/api";



type ApplicationStatus = {

  id?: number;

  company_name?: string;

  status: "pending" | "approved" | "rejected";

  rejection_reason?: string | null;

  created_at?: string;

};



type ApplicationResponse = {

  success?: boolean;

  status?: boolean;

  message?: string;

  data?: ApplicationStatus;

};



type FormDataType = {

  company_name: string;

  contact_person: string;

  email: string;

  phone: string;

  password: string;

  password_confirmation: string;

  country: string;

  business_address: string;

  vat_number: string;

  company_registration_number: string;

  business_type: string;

};



const initialForm: FormDataType = {

  company_name: "",

  contact_person: "",

  email: "",

  phone: "",

  password: "",

  password_confirmation: "",

  country: "",

  business_address: "",

  vat_number: "",

  company_registration_number: "",

  business_type: "",

};



const phoneCountryCodes = [
  ["Afghanistan", "+93"], ["Albania", "+355"], ["Algeria", "+213"], ["American Samoa", "+1-684"], ["Andorra", "+376"], ["Angola", "+244"], ["Anguilla", "+1-264"], ["Antigua and Barbuda", "+1-268"], ["Argentina", "+54"], ["Armenia", "+374"], ["Aruba", "+297"], ["Australia", "+61"], ["Austria", "+43"], ["Azerbaijan", "+994"],
  ["Bahamas", "+1-242"], ["Bahrain", "+973"], ["Bangladesh", "+880"], ["Barbados", "+1-246"], ["Belarus", "+375"], ["Belgium", "+32"], ["Belize", "+501"], ["Benin", "+229"], ["Bermuda", "+1-441"], ["Bhutan", "+975"], ["Bolivia", "+591"], ["Bosnia and Herzegovina", "+387"], ["Botswana", "+267"], ["Brazil", "+55"], ["British Indian Ocean Territory", "+246"], ["Brunei", "+673"], ["Bulgaria", "+359"], ["Burkina Faso", "+226"], ["Burundi", "+257"],
  ["Cambodia", "+855"], ["Cameroon", "+237"], ["Canada", "+1"], ["Cape Verde", "+238"], ["Cayman Islands", "+1-345"], ["Central African Republic", "+236"], ["Chad", "+235"], ["Chile", "+56"], ["China", "+86"], ["Colombia", "+57"], ["Comoros", "+269"], ["Congo", "+242"], ["Cook Islands", "+682"], ["Costa Rica", "+506"], ["Croatia", "+385"], ["Cuba", "+53"], ["Curacao", "+599"], ["Cyprus", "+357"], ["Czechia", "+420"],
  ["Denmark", "+45"], ["Djibouti", "+253"], ["Dominica", "+1-767"], ["Dominican Republic", "+1-809"], ["Ecuador", "+593"], ["Egypt", "+20"], ["El Salvador", "+503"], ["Equatorial Guinea", "+240"], ["Eritrea", "+291"], ["Estonia", "+372"], ["Eswatini", "+268"], ["Ethiopia", "+251"],
  ["Fiji", "+679"], ["Finland", "+358"], ["France", "+33"], ["French Guiana", "+594"], ["French Polynesia", "+689"], ["Gabon", "+241"], ["Gambia", "+220"], ["Georgia", "+995"], ["Germany", "+49"], ["Ghana", "+233"], ["Gibraltar", "+350"], ["Greece", "+30"], ["Greenland", "+299"], ["Grenada", "+1-473"], ["Guadeloupe", "+590"], ["Guam", "+1-671"], ["Guatemala", "+502"], ["Guernsey", "+44-1481"], ["Guinea", "+224"], ["Guinea-Bissau", "+245"], ["Guyana", "+592"],
  ["Haiti", "+509"], ["Honduras", "+504"], ["Hong Kong", "+852"], ["Hungary", "+36"], ["Iceland", "+354"], ["India", "+91"], ["Indonesia", "+62"], ["Iran", "+98"], ["Iraq", "+964"], ["Ireland", "+353"], ["Isle of Man", "+44-1624"], ["Israel", "+972"], ["Italy", "+39"], ["Jamaica", "+1-876"], ["Japan", "+81"], ["Jersey", "+44-1534"], ["Jordan", "+962"], ["Kazakhstan", "+7"], ["Kenya", "+254"], ["Kiribati", "+686"], ["Kosovo", "+383"], ["Kuwait", "+965"], ["Kyrgyzstan", "+996"],
  ["Laos", "+856"], ["Latvia", "+371"], ["Lebanon", "+961"], ["Lesotho", "+266"], ["Liberia", "+231"], ["Libya", "+218"], ["Liechtenstein", "+423"], ["Lithuania", "+370"], ["Luxembourg", "+352"], ["Macao", "+853"], ["Madagascar", "+261"], ["Malawi", "+265"], ["Malaysia", "+60"], ["Maldives", "+960"], ["Mali", "+223"], ["Malta", "+356"], ["Marshall Islands", "+692"], ["Martinique", "+596"], ["Mauritania", "+222"], ["Mauritius", "+230"], ["Mayotte", "+262"], ["Mexico", "+52"], ["Micronesia", "+691"], ["Moldova", "+373"], ["Monaco", "+377"], ["Mongolia", "+976"], ["Montenegro", "+382"], ["Montserrat", "+1-664"], ["Morocco", "+212"], ["Mozambique", "+258"], ["Myanmar", "+95"],
  ["Namibia", "+264"], ["Nauru", "+674"], ["Nepal", "+977"], ["Netherlands", "+31"], ["New Caledonia", "+687"], ["New Zealand", "+64"], ["Nicaragua", "+505"], ["Niger", "+227"], ["Nigeria", "+234"], ["Niue", "+683"], ["North Korea", "+850"], ["North Macedonia", "+389"], ["Norway", "+47"], ["Oman", "+968"], ["Pakistan", "+92"], ["Palau", "+680"], ["Palestine", "+970"], ["Panama", "+507"], ["Papua New Guinea", "+675"], ["Paraguay", "+595"], ["Peru", "+51"], ["Philippines", "+63"], ["Poland", "+48"], ["Portugal", "+351"], ["Puerto Rico", "+1-787"], ["Qatar", "+974"],
  ["Romania", "+40"], ["Russia", "+7"], ["Rwanda", "+250"], ["Saint Kitts and Nevis", "+1-869"], ["Saint Lucia", "+1-758"], ["Saint Vincent and the Grenadines", "+1-784"], ["Samoa", "+685"], ["San Marino", "+378"], ["Sao Tome and Principe", "+239"], ["Saudi Arabia", "+966"], ["Senegal", "+221"], ["Serbia", "+381"], ["Seychelles", "+248"], ["Sierra Leone", "+232"], ["Singapore", "+65"], ["Slovakia", "+421"], ["Slovenia", "+386"], ["Solomon Islands", "+677"], ["Somalia", "+252"], ["South Africa", "+27"], ["South Korea", "+82"], ["South Sudan", "+211"], ["Spain", "+34"], ["Sri Lanka", "+94"], ["Sudan", "+249"], ["Suriname", "+597"], ["Sweden", "+46"], ["Switzerland", "+41"], ["Syria", "+963"], ["Taiwan", "+886"], ["Tajikistan", "+992"], ["Tanzania", "+255"], ["Thailand", "+66"], ["Timor-Leste", "+670"], ["Togo", "+228"], ["Tokelau", "+690"], ["Tonga", "+676"], ["Trinidad and Tobago", "+1-868"], ["Tunisia", "+216"], ["Turkey", "+90"], ["Turkmenistan", "+993"], ["Turks and Caicos Islands", "+1-649"], ["Tuvalu", "+688"], ["Uganda", "+256"], ["Ukraine", "+380"], ["United Arab Emirates", "+971"], ["United Kingdom", "+44"], ["United States", "+1"], ["Uruguay", "+598"], ["Uzbekistan", "+998"], ["Vanuatu", "+678"], ["Vatican City", "+39"], ["Venezuela", "+58"], ["Vietnam", "+84"], ["Yemen", "+967"], ["Zambia", "+260"], ["Zimbabwe", "+263"],
] as const;

const inputClass =

  "mt-1.5 w-full rounded-xl border border-[#34302a] bg-[#0b0d10] px-3.5 py-2.5 text-sm text-[#f4efe3] outline-none transition placeholder:text-[#716b60] hover:border-[#75613a] focus:border-[#d4af37] focus:ring-2 focus:ring-[#d4af37]/10";



const labelClass =

  "block text-[11px] font-semibold uppercase tracking-[.13em] text-[#c4bdae]";



const steps = [

  {

    number: "01",

    title: "Business profile",

    subtitle: "Company & contact details",

    icon: Building2,

  },

  {

    number: "02",

    title: "Account security",

    subtitle: "Create your supplier login",

    icon: LockKeyhole,

  },

  {

    number: "03",

    title: "Verification",

    subtitle: "Documents & final review",

    icon: FileCheck2,

  },

];



const Field = ({
  label,
  required,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) => (
  <div className="min-w-0">
    <label className={labelClass}>
      {label} {required && <span className="text-[#d4af37]">*</span>}
    </label>
    {children}
    {error && (
      <p className="mt-1.5 text-[11px] leading-4 text-rose-400">{error}</p>
    )}
  </div>
);


export default function BecomeBusinessSupplierPage() {

  const [form, setForm] = useState<FormDataType>(initialForm);
  const [phoneCountryCode, setPhoneCountryCode] = useState("+91");
  const [localPhone, setLocalPhone] = useState("");

  const [businessLicense, setBusinessLicense] = useState<File | null>(null);

  const [step, setStep] = useState(0);

  const [loading, setLoading] = useState(false);

  const [statusLoading, setStatusLoading] = useState(false);

  const [application, setApplication] = useState<ApplicationStatus | null>(null);

  const [statusEmail, setStatusEmail] = useState("");
  const [statusEmailError, setStatusEmailError] = useState("");

  const [success, setSuccess] = useState("");

  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [licensePreview, setLicensePreview] = useState("");

  const licensePreviewRef = useRef("");



  const updateForm = (key: keyof FormDataType, value: string) => {
    setForm((old) => ({ ...old, [key]: value }));
    setFieldErrors((old) => ({ ...old, [key]: "" }));
    setError("");
  };

  const handleLicenseChange = (file?: File) => {
    setFieldErrors((old) => ({ ...old, business_license: "" }));

    if (!file) {
      setBusinessLicense(null);
      if (licensePreviewRef.current) {
        URL.revokeObjectURL(licensePreviewRef.current);
        licensePreviewRef.current = "";
      }
      setLicensePreview("");
      return;
    }

    const allowedTypes = ["image/jpeg", "image/png", "application/pdf"];
    if (!allowedTypes.includes(file.type)) {
      setFieldErrors((old) => ({
        ...old,
        business_license: "Please upload a JPG, PNG or PDF file.",
      }));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFieldErrors((old) => ({
        ...old,
        business_license: "Business license must be 5 MB or smaller.",
      }));
      return;
    }

    if (licensePreviewRef.current) {
      URL.revokeObjectURL(licensePreviewRef.current);
    }

    const previewUrl = URL.createObjectURL(file);
    licensePreviewRef.current = previewUrl;
    setLicensePreview(previewUrl);
    setBusinessLicense(file);
  };

  useEffect(() => {
    return () => {
      if (licensePreviewRef.current) {
        URL.revokeObjectURL(licensePreviewRef.current);
      }
    };
  }, []);

  const validateStep = (currentStep: number) => {
    const errors: Record<string, string> = {};

    if (currentStep === 0) {
      const requiredFields: Array<[keyof FormDataType, string]> = [
        ["company_name", "Company name"],
        ["contact_person", "Contact person"],
        ["email", "Business email"],
        ["phone", "Phone number"],
        ["country", "Country"],
        ["business_address", "Business address"],
      ];

      requiredFields.forEach(([key, label]) => {
        if (!form[key].trim()) errors[key] = `${label} is required.`;
      });

      if (!form.business_type) {
        errors.business_type = "Please select a business type.";
      }

      if (
        form.company_name.trim() &&
        form.company_name.trim().length < 2
      ) {
        errors.company_name = "Company name must be at least 2 characters.";
      }

      if (
        form.contact_person.trim() &&
        !/^[a-zA-Z\s.'-]{2,}$/.test(form.contact_person.trim())
      ) {
        errors.contact_person = "Please enter a valid contact person name.";
      }

      if (
        form.email.trim() &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())
      ) {
        errors.email = "Please enter a valid business email address.";
      }

      const phoneDigits = localPhone.replace(/\D/g, "");
      if (localPhone.trim() && (phoneDigits.length < 4 || phoneDigits.length > 14)) {
        errors.phone = "Please enter a valid phone number (4–14 digits).";
      }

      if (
        form.country.trim() &&
        !/^[a-zA-Z\s.'-]{2,}$/.test(form.country.trim())
      ) {
        errors.country = "Please enter a valid country name.";
      }

      if (
        form.business_address.trim() &&
        form.business_address.trim().length < 5
      ) {
        errors.business_address = "Please enter a complete business address.";
      }

      // Optional fields are validated only when a value is entered.
      if (
        form.vat_number.trim() &&
        !/^[a-zA-Z0-9\-\/ ]{3,30}$/.test(form.vat_number.trim())
      ) {
        errors.vat_number = "Please enter a valid VAT number.";
      }

      if (
        form.company_registration_number.trim() &&
        !/^[a-zA-Z0-9\-/ ]{3,30}$/.test(form.company_registration_number.trim())
      ) {
        errors.company_registration_number =
          "Please enter a valid registration number.";
      }
    }

    if (currentStep === 1) {
      if (!form.password) {
        errors.password = "Password is required.";
      } else if (form.password.length < 8) {
        errors.password = "Password must be at least 8 characters.";
      } else if (!/(?=.*[A-Za-z])(?=.*\d)/.test(form.password)) {
        errors.password = "Password must contain at least one letter and one number.";
      }

      if (!form.password_confirmation) {
        errors.password_confirmation = "Please confirm your password.";
      } else if (form.password !== form.password_confirmation) {
        errors.password_confirmation = "Passwords do not match.";
      }
    }

    const stepKeys =
      currentStep === 0
        ? [
            "company_name", "contact_person", "email", "phone",
            "business_type", "country", "business_address",
            "vat_number", "company_registration_number",
          ]
        : ["password", "password_confirmation"];

    setFieldErrors((old) => {
      const next = { ...old };
      stepKeys.forEach((key) => delete next[key]);
      return { ...next, ...errors };
    });

    return Object.keys(errors).length === 0;
  };

  const goNext = () => {

    setError("");

    if (!validateStep(step)) return;

    setStep((current) => Math.min(current + 1, steps.length - 1));

    window.scrollTo({ top: 0, behavior: "smooth" });

  };



  const goBack = () => {

    setError("");

    setStep((current) => Math.max(current - 1, 0));

    window.scrollTo({ top: 0, behavior: "smooth" });

  };



  const submitApplication = async (event: React.FormEvent) => {

    event.preventDefault();

    setError("");

    setSuccess("");



    // Never submit the application from Step 1 or Step 2.

    // Enter key / implicit form submission should only advance the wizard.

    if (step < 2) {

      if (validateStep(step)) {

        setStep((current) => Math.min(current + 1, 2));

        window.scrollTo({ top: 0, behavior: "smooth" });

      }

      return;

    }



    // Validate all required earlier steps only on the final step.

    if (!validateStep(0)) {

      setStep(0);

      return;

    }



    if (!validateStep(1)) {

      setStep(1);

      return;

    }



    setLoading(true);



    try {

      const body = new FormData();



      Object.entries(form).forEach(([key, value]) => {
        body.append(key, String(value));
      });



      if (businessLicense) {

        body.append("business_license", businessLicense);

      }



      const response = await postFormDataApi<ApplicationResponse>(

        "/b2b/applications",

        body

      );



      if (response.success === false || response.status === false) {

        throw new Error(

          response.message || "Unable to submit your application."

        );

      }



      setSuccess(

        response.message ||

          "Your B2B application has been submitted successfully."

      );



      setApplication({

        ...response.data,

        company_name: form.company_name,

        status: "pending",

      });



      setStatusEmail(form.email);

      window.scrollTo({ top: 0, behavior: "smooth" });

    } catch (err) {

      setError(

        err instanceof Error

          ? err.message

          : "Something went wrong. Please try again."

      );

    } finally {

      setLoading(false);

    }

  };



  const checkApplicationStatus = async (event: React.FormEvent) => {

    event.preventDefault();

    setError("");

    setSuccess("");

    setStatusLoading(true);



    setStatusEmailError("");

    if (!statusEmail.trim()) {
      setStatusEmailError("Email address is required.");
      return;
    }
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(statusEmail.trim())) {
      setStatusEmailError("Please enter a valid email address.");
      return;
    }

    setStatusLoading(true);

    try {

      const response = await postApi<ApplicationResponse>(

        "/b2b/applications/status",

        { email: statusEmail }

      );



      if (response.success === false || response.status === false) {

        throw new Error(

          response.message || "Unable to find your application."

        );

      }



      setApplication(response.data || null);



      if (!response.data) {

        setSuccess(response.message || "Application status fetched.");

      }

    } catch (err) {

      setError(

        err instanceof Error

          ? err.message

          : "Unable to check application status."

      );

    } finally {

      setStatusLoading(false);

    }

  };



  const statusConfig = {

    pending: {

      title: "Application Under Review",

      description:

        "Our verification team is reviewing your business information.",

      icon: <Clock3 size={22} />,

      className: "border-amber-500/25 bg-amber-500/[.07] text-amber-200",

    },

    approved: {

      title: "Application Approved",

      description: "Your business supplier application has been approved.",

      icon: <CheckCircle2 size={22} />,

      className: "border-emerald-500/25 bg-emerald-500/[.07] text-emerald-200",

    },

    rejected: {

      title: "Application Rejected",

      description:

        application?.rejection_reason ||

        "Please contact the support team for more information.",

      icon: <AlertCircle size={22} />,

      className: "border-rose-500/25 bg-rose-500/[.07] text-rose-200",

    },

  };



  return (

    <main className="min-h-screen bg-[#080a0d] px-3 py-3 text-white sm:px-6 sm:py-4">

      <div className="pointer-events-none fixed inset-0 overflow-hidden">

        <div className="absolute -left-40 top-10 h-96 w-96 rounded-full bg-[#b88b2b]/[.07] blur-[120px]" />

        <div className="absolute -right-40 top-[35%] h-96 w-96 rounded-full bg-[#8c6a28]/[.06] blur-[130px]" />

        <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-[#b88b2b]/[.035] blur-[120px]" />

      </div>



      <div className="relative mx-auto max-w-5xl">

        <Link

          href="/"

          className="mb-3 inline-flex items-center gap-2 text-xs font-semibold text-[#aaa294] transition hover:text-[#e6c96e]"

        >

          <ArrowLeft size={15} />

          Back to marketplace

        </Link>



        <section className="relative mb-4 overflow-hidden rounded-3xl border border-[#554526]/70 bg-gradient-to-br from-[#1a1915] via-[#111315] to-[#0d1012] p-4 shadow-[0_25px_90px_rgba(0,0,0,.28)] sm:p-5">

          <div className="absolute right-0 top-0 h-48 w-48 rounded-full border border-[#d4af37]/10" />

          <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[#d4af37]/[.06] blur-3xl" />

          <div className="relative">

            <div className="flex items-center gap-3">

              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#d4af37]/30 bg-[#d4af37]/10 text-[#e4c66b]">

                <Building2 size={24} />

              </div>

              <div>

                <span className="text-[10px] font-bold tracking-[.2em] text-[#c6a34a]">

                  BUSINESS PARTNERSHIP

                </span>

                <h1 className="mt-1 text-2xl font-semibold text-[#f2ecdf] sm:text-3xl">

                  Become a Business Supplier

                </h1>

              </div>

            </div>



            <p className="mt-2 max-w-2xl text-xs leading-5 text-[#a9a193]">

              Register your company with NEOS7 Gold and apply for a business

              supplier partnership. Complete the guided application in three

              simple steps.

            </p>



            <div className="mt-3 flex flex-wrap gap-3 text-xs text-[#c5bda9]">

              <span className="flex items-center gap-2">

                <ShieldCheck size={15} className="text-[#d4af37]" />

                Secure business verification

              </span>

              <span className="flex items-center gap-2">

                <FileText size={15} className="text-[#d4af37]" />

                Document review

              </span>

              <span className="flex items-center gap-2">

                <CheckCircle2 size={15} className="text-[#d4af37]" />

                Guided 3-step application

              </span>

            </div>

          </div>

        </section>



        {success && (

          <div className="mb-3 flex items-start gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/[.07] p-4 text-sm text-emerald-200">

            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />

            <p>{success}</p>

          </div>

        )}



        {error && (

          <div className="mb-3 flex items-start gap-3 rounded-xl border border-rose-500/25 bg-rose-500/[.07] p-4 text-sm text-rose-200">

            <AlertCircle size={18} className="mt-0.5 shrink-0" />

            <p>{error}</p>

          </div>

        )}



        {application && (

          <div

            className={`mb-6 rounded-2xl border p-5 ${

              statusConfig[application.status].className

            }`}

          >

            <div className="flex items-start gap-3">

              {statusConfig[application.status].icon}

              <div>

                <h2 className="font-semibold">

                  {statusConfig[application.status].title}

                </h2>

                <p className="mt-1 text-sm leading-6 opacity-80">

                  {statusConfig[application.status].description}

                </p>

                {application.id && (

                  <p className="mt-2 text-xs opacity-70">

                    Application ID: #{application.id}

                  </p>

                )}

              </div>

            </div>

          </div>

        )}



        {!application && (

          <form

            onSubmit={submitApplication}

            className="overflow-hidden rounded-2xl border border-[#383127] bg-[#111417] shadow-[0_25px_80px_rgba(0,0,0,.24)]"

          >

            <div className="border-b border-[#302b23] bg-gradient-to-r from-[#191812] to-[#111417] px-4 py-4 sm:px-6 sm:py-4">

              <div className="mb-3 flex items-center justify-between gap-4">

                <div>

                  <p className="text-[10px] font-bold tracking-[.2em] text-[#c6a34a]">

                    SUPPLIER ONBOARDING

                  </p>

                  <h2 className="mt-1 text-lg font-semibold text-[#f2ecdf]">

                    Application details

                  </h2>

                </div>

                <span className="rounded-full border border-[#d4af37]/25 bg-[#d4af37]/[.07] px-3 py-1.5 text-[10px] font-bold text-[#e4c66b]">

                  STEP {step + 1} OF 3

                </span>

              </div>



              <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-[#302b23]">

                <div

                  className="h-full rounded-full bg-gradient-to-r from-[#a77a22] via-[#d4af37] to-[#f0d987] transition-all duration-500"

                  style={{ width: `${((step + 1) / 3) * 100}%` }}

                />

              </div>



              <div className="grid grid-cols-3 gap-2 sm:gap-4">

                {steps.map((item, index) => {

                  const Icon = item.icon;

                  const complete = index < step;

                  const active = index === step;



                  return (

                    <button

                      type="button"

                      key={item.number}

                      onClick={() => {

                        if (index < step) {

                          setError("");

                          setStep(index);

                        }

                      }}

                      className={`group min-w-0 text-left ${

                        index < step ? "cursor-pointer" : "cursor-default"

                      }`}

                    >

                      <div className="mb-2 flex items-center gap-2">

                        <span

                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-xs transition ${

                            complete

                              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"

                              : active

                              ? "border-[#d4af37]/50 bg-[#d4af37]/15 text-[#f0d987]"

                              : "border-[#393329] bg-[#0b0d10] text-[#746d61]"

                          }`}

                        >

                          {complete ? <Check size={15} /> : <Icon size={15} />}

                        </span>

                        <span

                          className={`hidden text-[10px] font-bold tracking-[.12em] sm:inline ${

                            active ? "text-[#d9bd69]" : "text-[#716b60]"

                          }`}

                        >

                          {item.number}

                        </span>

                      </div>

                      <p

                        className={`truncate text-[11px] font-bold sm:text-xs ${

                          active ? "text-[#f2ecdf]" : "text-[#a49b8b]"

                        }`}

                      >

                        {item.title}

                      </p>

                      <p className="mt-1 hidden truncate text-[10px] text-[#716b60] md:block">

                        {item.subtitle}

                      </p>

                    </button>

                  );

                })}

              </div>

            </div>



            <div className="min-h-[300px] px-4 py-5 sm:px-6 sm:py-5">

              {step === 0 && (

                <div className="animate-in fade-in duration-300">

                  <div className="mb-4 flex items-start gap-3">

                    <div className="rounded-xl border border-[#d4af37]/20 bg-[#d4af37]/[.08] p-2.5 text-[#d8b957]">

                      <Building2 size={19} />

                    </div>

                    <div>

                      <p className="text-[10px] font-bold tracking-[.18em] text-[#c6a34a]">

                        STEP 01 · BUSINESS PROFILE

                      </p>

                      <h3 className="mt-1 text-lg font-semibold text-[#f2ecdf]">

                        Tell us about your company

                      </h3>

                      <p className="mt-1 text-xs leading-5 text-[#8f887c]">

                        Provide your registered company and primary contact

                        information.

                      </p>

                    </div>

                  </div>



                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

                    <Field label="Company name" required error={fieldErrors.company_name}>

                      <input

                        className={inputClass}

                        value={form.company_name}

                        onChange={(e) =>

                          updateForm("company_name", e.target.value)

                        }

                        placeholder="Registered company name"

                      />

                    </Field>



                    <Field label="Contact person" required error={fieldErrors.contact_person}>

                      <input

                        className={inputClass}

                        value={form.contact_person}

                        onChange={(e) =>

                          updateForm("contact_person", e.target.value)

                        }

                        placeholder="Full name of contact person"

                      />

                    </Field>



                    <Field label="Business email address" required error={fieldErrors.email}>

                      <input

                        type="email"

                        className={inputClass}

                        value={form.email}

                        onChange={(e) => updateForm("email", e.target.value)}

                        placeholder="company@example.com"

                      />

                    </Field>



                    <Field label="Phone number" required error={fieldErrors.phone}>
                      <div className="mt-1.5 flex gap-2">
                        <select
                          aria-label="Country calling code"
                          className={`${inputClass} mt-0 w-[42%] min-w-[130px] max-w-[190px]`}
                          value={phoneCountryCode}
                          onChange={(e) => {
                            const code = e.target.value;
                            setPhoneCountryCode(code);
                            updateForm("phone", localPhone.replace(/\D/g, "") ? `+${code.replace(/\D/g, "")}${localPhone.replace(/\D/g, "")}` : "");
                          }}
                        >
                          {phoneCountryCodes.map(([countryName, code], index) => (
                            <option key={`${countryName}-${index}`} value={code}>
                              {countryName} ({code})
                            </option>
                          ))}
                        </select>
                        <input
                          type="tel"
                          inputMode="numeric"
                          className={`${inputClass} mt-0 flex-1 min-w-0`}
                          value={localPhone}
                          onChange={(e) => {
                            const value = e.target.value.replace(/[^0-9\s()-]/g, "");
                            setLocalPhone(value);
                            updateForm("phone", value.replace(/\D/g, "") ? `+${phoneCountryCode.replace(/\D/g, "")}${value.replace(/\D/g, "")}` : "");
                          }}
                          placeholder="Enter phone number"
                        />
                      </div>
                    </Field>



                    <Field label="Business type" required error={fieldErrors.business_type}>

                      <select

                        className={inputClass}

                        value={form.business_type}

                        onChange={(e) =>

                          updateForm("business_type", e.target.value)

                        }

                      >

                        <option value="">Select business type</option>

                        <option value="manufacturer">Manufacturer</option>

                        <option value="wholesaler">Wholesaler</option>

                        <option value="distributor">Distributor</option>

                        <option value="retailer">Retailer</option>

                        <option value="other">Other</option>

                      </select>

                    </Field>



                    <Field label="Country" required error={fieldErrors.country}>

                      <input

                        className={inputClass}

                        value={form.country}

                        onChange={(e) => updateForm("country", e.target.value)}

                        placeholder="Enter country"

                      />

                    </Field>



                    <div className="sm:col-span-2">

                      <Field label="Business address" required error={fieldErrors.business_address}>

                        <textarea

                          className={inputClass}

                          rows={3}

                          value={form.business_address}

                          onChange={(e) =>

                            updateForm("business_address", e.target.value)

                          }

                          placeholder="Registered business address"

                        />

                      </Field>

                    </div>



                    <Field label="VAT number" error={fieldErrors.vat_number}>

                      <input

                        className={inputClass}

                        value={form.vat_number}

                        onChange={(e) =>

                          updateForm("vat_number", e.target.value)

                        }

                        placeholder="Enter VAT number (optional)"

                      />

                    </Field>



                    <Field label="Company registration number" error={fieldErrors.company_registration_number}>

                      <input

                        className={inputClass}

                        value={form.company_registration_number}

                        onChange={(e) =>

                          updateForm(

                            "company_registration_number",

                            e.target.value

                          )

                        }

                        placeholder="Registration number (optional)"

                      />

                    </Field>

                  </div>

                </div>

              )}



              {step === 1 && (

                <div className="animate-in fade-in duration-300">

                  <div className="mb-4 flex items-start gap-3">

                    <div className="rounded-xl border border-[#d4af37]/20 bg-[#d4af37]/[.08] p-2.5 text-[#d8b957]">

                      <LockKeyhole size={19} />

                    </div>

                    <div>

                      <p className="text-[10px] font-bold tracking-[.18em] text-[#c6a34a]">

                        STEP 02 · ACCOUNT SECURITY

                      </p>

                      <h3 className="mt-1 text-lg font-semibold text-[#f2ecdf]">

                        Secure your supplier account

                      </h3>

                      <p className="mt-1 text-xs leading-5 text-[#8f887c]">

                        These credentials will be used to access your business

                        supplier account.

                      </p>

                    </div>

                  </div>



                  <div className="mb-5 rounded-xl border border-[#d4af37]/15 bg-[#d4af37]/[.04] p-4">

                    <div className="flex items-center gap-2 text-xs font-semibold text-[#e2c66e]">

                      <ShieldCheck size={15} />

                      Account protection

                    </div>

                    <p className="mt-1 text-xs leading-5 text-[#8f887c]">

                      Use a unique password with at least 8 characters. Do not

                      share your credentials with anyone.

                    </p>

                  </div>



                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

                    <Field label="Create password" required error={fieldErrors.password}>
                      <div className="relative">
                        <input
                          type={showPassword ? "text" : "password"}
                          autoComplete="new-password"
                          className={`${inputClass} pr-11`}
                          value={form.password}
                          onChange={(e) => updateForm("password", e.target.value)}
                          placeholder="Minimum 8 characters"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((value) => !value)}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#a69d8e] transition hover:text-[#e2c36b]"
                        >
                          {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </Field>



                    <Field label="Confirm password" required error={fieldErrors.password_confirmation}>
                      <div className="relative">
                        <input
                          type={showConfirmPassword ? "text" : "password"}
                          autoComplete="new-password"
                          className={`${inputClass} pr-11`}
                          value={form.password_confirmation}
                          onChange={(e) => updateForm("password_confirmation", e.target.value)}
                          placeholder="Re-enter your password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword((value) => !value)}
                          aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#a69d8e] transition hover:text-[#e2c36b]"
                        >
                          {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </Field>

                  </div>



                  <div className="mt-4 rounded-xl border border-[#302b23] bg-[#0b0d10] p-4">

                    <p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#8f887c]">

                      Account email

                    </p>

                    <p className="mt-2 flex items-center gap-2 text-sm text-[#e9dfc9]">

                      <Mail size={15} className="text-[#c6a34a]" />

                      {form.email || "Add your business email in Step 1"}

                    </p>

                  </div>

                </div>

              )}



              {step === 2 && (

                <div className="animate-in fade-in duration-300">

                  <div className="mb-4 flex items-start gap-3">

                    <div className="rounded-xl border border-[#d4af37]/20 bg-[#d4af37]/[.08] p-2.5 text-[#d8b957]">

                      <FileCheck2 size={19} />

                    </div>

                    <div>

                      <p className="text-[10px] font-bold tracking-[.18em] text-[#c6a34a]">

                        STEP 03 · VERIFICATION & REVIEW

                      </p>

                      <h3 className="mt-1 text-lg font-semibold text-[#f2ecdf]">

                        Add your business license

                      </h3>

                      <p className="mt-1 text-xs leading-5 text-[#8f887c]">

                        Upload a supporting document and review your details

                        before submitting.

                      </p>

                    </div>

                  </div>



                  <div className="rounded-2xl border border-dashed border-[#62502c] bg-gradient-to-br from-[#d4af37]/[.06] to-transparent p-5 sm:p-6">
                    {businessLicense ? (
                      <div className="space-y-4">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#d4af37]/25 bg-[#d4af37]/10 text-[#e0c36d]">
                              <FileText size={21} />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[#f2ecdf]">
                                {businessLicense.name}
                              </p>
                              <p className="mt-1 text-[10px] text-emerald-300">
                                Ready to upload · {(businessLicense.size / 1024 / 1024).toFixed(2)} MB
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleLicenseChange(undefined)}
                            className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-rose-500/20 px-3 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/10 sm:self-auto"
                          >
                            <X size={14} />
                            Remove file
                          </button>
                        </div>

                        {businessLicense.type.startsWith("image/") && (
                          <div className="rounded-xl border border-[#62502c] bg-[#0b0d10] p-3">
                            <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#d9b95f]">
                              Business license image preview
                            </p>
                            <img
                              src={licensePreview}
                              alt="Business license preview"
                              className="max-h-80 w-full rounded-lg object-contain"
                            />
                          </div>
                        )}

                        {businessLicense.type === "application/pdf" && (
                          <div className="overflow-hidden rounded-xl border border-[#62502c] bg-[#0b0d10]">
                            <div className="border-b border-[#302b23] px-3 py-2">
                              <p className="text-[10px] font-bold uppercase tracking-wider text-[#d9b95f]">
                                Business license PDF preview
                              </p>
                            </div>
                            <iframe
                              src={licensePreview}
                              title="Business license PDF preview"
                              className="h-80 w-full"
                            />
                          </div>
                        )}
                      </div>
                    ) : (
                      <label className="flex cursor-pointer flex-col items-center text-center">
                        <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-[#d4af37]/25 bg-[#d4af37]/10 text-[#d8b957]">
                          <UploadCloud size={23} />
                        </span>
                        <span className="text-sm font-semibold text-[#e3c875]">
                          Choose business license
                        </span>
                        <span className="mt-1 text-xs text-[#8f887c]">
                          JPG, PNG or PDF · Maximum 5 MB
                        </span>
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                          className="hidden"
                          onChange={(e) => handleLicenseChange(e.target.files?.[0])}
                        />
                      </label>
                    )}
                  </div>

                  {fieldErrors.business_license && (
                    <p className="mt-2 text-[11px] text-rose-400">
                      {fieldErrors.business_license}
                    </p>
                  )}

                  <p className="mt-2 text-[10px] text-[#746d61]">
                    Business license upload is optional. You can submit the
                    application without a document if it is not currently
                    available.
                  </p>

                  <div className="mt-5">

                    <div className="mb-3 flex items-center justify-between">

                      <h4 className="text-sm font-semibold text-[#f2ecdf]">

                        Application review

                      </h4>

                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#c6a34a]">

                        Final check

                      </span>

                    </div>



                    <div className="overflow-hidden rounded-xl border border-[#302b23] bg-[#0b0d10]">

                      <div className="grid gap-4 border-b border-[#302b23] p-4 sm:grid-cols-2">

                        <div>

                          <p className="text-[10px] uppercase tracking-wider text-[#716b60]">

                            Company

                          </p>

                          <p className="mt-1 text-sm font-medium text-[#eee7d8]">

                            {form.company_name}

                          </p>

                        </div>

                        <div>

                          <p className="text-[10px] uppercase tracking-wider text-[#716b60]">

                            Contact person

                          </p>

                          <p className="mt-1 text-sm font-medium text-[#eee7d8]">

                            {form.contact_person}

                          </p>

                        </div>

                        <div>

                          <p className="text-[10px] uppercase tracking-wider text-[#716b60]">

                            Email

                          </p>

                          <p className="mt-1 break-all text-sm font-medium text-[#eee7d8]">

                            {form.email}

                          </p>

                        </div>

                        <div>

                          <p className="text-[10px] uppercase tracking-wider text-[#716b60]">

                            Phone

                          </p>

                          <p className="mt-1 text-sm font-medium text-[#eee7d8]">

                            {form.phone}

                          </p>

                        </div>

                        <div>

                          <p className="text-[10px] uppercase tracking-wider text-[#716b60]">

                            Business type

                          </p>

                          <p className="mt-1 text-sm font-medium capitalize text-[#eee7d8]">

                            {form.business_type}

                          </p>

                        </div>

                        <div>

                          <p className="text-[10px] uppercase tracking-wider text-[#716b60]">

                            Country

                          </p>

                          <p className="mt-1 text-sm font-medium text-[#eee7d8]">

                            {form.country}

                          </p>

                        </div>

                        <div className="sm:col-span-2">

                          <p className="text-[10px] uppercase tracking-wider text-[#716b60]">

                            Business address

                          </p>

                          <p className="mt-1 text-sm font-medium text-[#eee7d8]">

                            {form.business_address}

                          </p>

                        </div>

                        <div>

                          <p className="text-[10px] uppercase tracking-wider text-[#716b60]">

                            VAT number

                          </p>

                          <p className="mt-1 text-sm font-medium text-[#eee7d8]">

                            {form.vat_number || "Not provided"}

                          </p>

                        </div>

                        <div>

                          <p className="text-[10px] uppercase tracking-wider text-[#716b60]">

                            Registration number

                          </p>

                          <p className="mt-1 text-sm font-medium text-[#eee7d8]">

                            {form.company_registration_number || "Not provided"}

                          </p>

                        </div>

                      </div>

                      <div className="flex items-center justify-between gap-3 p-4">

                        <div>

                          <p className="text-[10px] uppercase tracking-wider text-[#716b60]">

                            Verification document

                          </p>

                          <p className="mt-1 text-xs font-medium text-[#eee7d8]">

                            {businessLicense?.name || "No document attached"}

                          </p>

                        </div>

                        <span className="rounded-full border border-emerald-500/20 bg-emerald-500/[.07] px-2.5 py-1 text-[10px] font-semibold text-emerald-300">

                          {businessLicense ? "Attached" : "Optional"}

                        </span>

                      </div>

                    </div>

                  </div>



                  <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#d4af37]/15 bg-[#d4af37]/[.04] p-4">

                    <ShieldCheck size={17} className="mt-0.5 shrink-0 text-[#d4af37]" />

                    <p className="text-xs leading-5 text-[#a9a193]">

                      By submitting, you confirm that the information provided

                      is accurate and authorize NEOS7 Gold to review your

                      business supplier application.

                    </p>

                  </div>

                </div>

              )}

            </div>



            <div className="flex flex-col-reverse gap-3 border-t border-[#302b23] bg-[#0d1012] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">

              <div className="text-[10px] text-[#716b60]">

                <span className="text-[#c6a34a]">*</span> Required information

              </div>



              <div className="flex flex-col-reverse gap-3 sm:flex-row">

                {step > 0 && (

                  <button

                    type="button"

                    onClick={goBack}

                    disabled={loading}

                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#514735] px-5 py-3 text-xs font-bold text-[#c9c0ae] transition hover:border-[#b18a38] hover:text-white disabled:opacity-50"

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

                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#b68a2d] to-[#e0c36d] px-6 py-3 text-xs font-extrabold text-[#17130a] shadow-lg shadow-[#b68a2d]/10 transition hover:brightness-110"

                  >

                    Continue

                    <ArrowRight size={15} />

                  </button>

                ) : (

                  <button

                    type="submit"

                    disabled={loading}

                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#b68a2d] to-[#f0d987] px-6 py-3 text-xs font-extrabold text-[#17130a] shadow-lg shadow-[#b68a2d]/15 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"

                  >

                    {loading ? (

                      <>

                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#17130a]/30 border-t-[#17130a]" />

                        Submitting application...

                      </>

                    ) : (

                      <>

                        <CheckCircle2 size={16} />

                        Submit application

                      </>

                    )}

                  </button>

                )}

              </div>

            </div>

          </form>

        )}



        <section className="mt-4 rounded-2xl border border-[#383127] bg-[#111417] p-4 sm:p-5">

          <div className="flex items-start gap-3">

            <div className="rounded-xl border border-[#d4af37]/20 bg-[#d4af37]/[.08] p-2 text-[#d8b957]">

              <FileCheck2 size={18} />

            </div>

            <div>

              <h2 className="text-lg font-semibold text-[#f2ecdf]">

                Already submitted an application?

              </h2>

              <p className="mt-1 text-xs leading-5 text-[#8f887c]">

                Enter your registered email address to check your application

                status.

              </p>

            </div>

          </div>



          <form

            onSubmit={checkApplicationStatus}

            className="mt-3 flex flex-col gap-2 sm:flex-row"

          >

            <div className="min-w-0 flex-1">
              <input
                type="email"
                className={inputClass}
                value={statusEmail}
                onChange={(e) => {
                  setStatusEmail(e.target.value);
                  setStatusEmailError("");
                }}
                placeholder="Enter registered email"
                required
                onBlur={() => {
                  if (!statusEmail.trim()) {
                    setStatusEmailError("Email address is required.");
                  } else if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(statusEmail.trim())) {
                    setStatusEmailError("Please enter a valid email address.");
                  } else {
                    setStatusEmailError("");
                  }
                }}
              />
              {statusEmailError && (
                <p className="mt-1.5 text-[11px] text-rose-400">{statusEmailError}</p>
              )}
            </div>

            <button

              type="submit"

              disabled={statusLoading}

              className="shrink-0 rounded-xl border border-[#8f702e] px-5 py-3 text-sm font-semibold text-[#e3c875] transition hover:bg-[#d4af37]/10 disabled:opacity-60"

            >

              {statusLoading ? "Checking..." : "Check Status"}

            </button>

          </form>
        </section>

      </div>

    </main>

  );

}
