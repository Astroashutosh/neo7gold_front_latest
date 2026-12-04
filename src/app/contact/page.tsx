
"use client";

import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { submitContactEnquiry } from "@/lib/api";

export default function ContactPage() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "General Enquiry",
    message: "",
  });

  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState("");

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;

    setForm((prev) => ({ ...prev, [name]: value }));

    setErrors((prev) => {
      const updated = { ...prev };
      delete updated[name];
      return updated;
    });

    setApiError("");
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!form.name.trim()) {
      newErrors.name = "Please enter your name.";
    } else if (form.name.length > 150) {
      newErrors.name = "Name cannot exceed 150 characters.";
    }

    if (!form.email.trim()) {
      newErrors.email = "Please enter your email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      newErrors.email = "Please enter a valid email address.";
    }

    if (!form.subject.trim()) {
      newErrors.subject = "Please select enquiry type.";
    }

    if (!form.message.trim()) {
      newErrors.message = "Please enter your message.";
    } else if (form.message.length > 5000) {
      newErrors.message = "Message cannot exceed 5000 characters.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setSubmitted(false);
    setApiError("");

    if (!validateForm()) return;

    try {
      setLoading(true);

      const response = await submitContactEnquiry({
        name: form.name.trim(),
        email: form.email.trim(),
        subject: form.subject,
        message: form.message.trim(),
      });

      if (response.success) {
        setSubmitted(true);

        setForm({
          name: "",
          email: "",
          subject: "General Enquiry",
          message: "",
        });

        setErrors({});
      } else {
        setApiError(response.message || "Unable to submit your enquiry.");
      }
    } catch (error: any) {
      const validationErrors = error?.errors;

      if (validationErrors && typeof validationErrors === "object") {
        const formattedErrors: Record<string, string> = {};

        Object.keys(validationErrors).forEach((key) => {
          formattedErrors[key] = Array.isArray(validationErrors[key])
            ? validationErrors[key][0]
            : String(validationErrors[key]);
        });

        setErrors(formattedErrors);
      } else {
        setApiError(
          error?.message || "Something went wrong. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const errorClass = "mt-2 text-xs text-red-400";

  return (
    <main className="min-h-screen bg-[#080806] px-5 py-20 text-[#f5edda] md:px-12">
      <div className="mx-auto max-w-7xl">
        <div className="mb-16 text-center">
          <p className="text-xs tracking-[0.45em] text-[#c9a84c]">
            WE WOULD LOVE TO HEAR FROM YOU
          </p>

          <h1 className="mt-6 font-serif text-5xl md:text-7xl">
            Get in <span className="italic text-[#c9a84c]">Touch.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-sm leading-8 text-[#aaa18e]">
            Whether you have a question about our jewellery, an order or a
            collaboration, we are here to help.
          </p>
        </div>

        <div className="grid overflow-hidden border border-[#c9a84c]/20 bg-[#100f0b] lg:grid-cols-[0.8fr_1.2fr]">
          <div className="relative flex flex-col justify-between overflow-hidden bg-[#17130b] p-8 md:p-12">
            <div className="pointer-events-none absolute -right-24 -top-20 h-80 w-80 rounded-full border border-[#c9a84c]/10" />

            <div className="relative">
              <p className="text-xs tracking-[0.35em] text-[#c9a84c]">
                CONTACT NEOS7 GOLD
              </p>

              <h2 className="mt-8 font-serif text-4xl leading-tight">
                A personal touch makes every experience special.
              </h2>

              <p className="mt-6 text-sm leading-8 text-[#aaa18e]">
                Send us your enquiry using the form. Our team will be happy to
                assist you.
              </p>
            </div>

            <div className="relative mt-16 border-t border-[#c9a84c]/20 pt-7">
              <p className="text-xs tracking-[0.25em] text-[#c9a84c]">
                NEOS7 GOLD
              </p>

              <p className="mt-3 text-sm text-[#aaa18e]">
                Luxury. Elegance. Individuality.
              </p>
            </div>
          </div>

          <div className="p-7 md:p-12">
            <h2 className="font-serif text-3xl">Send an Enquiry</h2>

            <p className="mt-3 text-sm text-[#938b79]">
              Fill in the details below.
            </p>

            {submitted ? (
              <div className="mt-10 border border-[#c9a84c]/30 bg-[#c9a84c]/5 p-7">
                <h3 className="font-serif text-2xl text-[#d9b65a]">
                  Thank you!
                </h3>

                <p className="mt-3 text-sm leading-7 text-[#aaa18e]">
                  Your enquiry has been submitted successfully. Our team will
                  get back to you soon.
                </p>

                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="mt-6 text-xs tracking-widest text-[#d9b65a] underline"
                >
                  SEND ANOTHER ENQUIRY
                </button>
              </div>
            ) : (
              <>
                {apiError && (
                  <div className="mt-6 border border-red-500/30 bg-red-500/5 p-4 text-sm text-red-400">
                    {apiError}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="mt-9 space-y-6">
                  <div className="grid gap-6 md:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-xs tracking-wider text-[#c9a84c]">
                        YOUR NAME
                      </label>

                      <input
                        required
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        placeholder="Enter your name"
                        maxLength={150}
                        className="w-full border-b border-[#c9a84c]/30 bg-transparent px-0 py-4 text-sm outline-none placeholder:text-[#625d51] focus:border-[#c9a84c]"
                      />

                      {errors.name && (
                        <p className={errorClass}>{errors.name}</p>
                      )}
                    </div>

                    <div>
                      <label className="mb-2 block text-xs tracking-wider text-[#c9a84c]">
                        EMAIL ADDRESS
                      </label>

                      <input
                        required
                        type="email"
                        name="email"
                        value={form.email}
                        onChange={handleChange}
                        placeholder="Enter your email"
                        maxLength={255}
                        className="w-full border-b border-[#c9a84c]/30 bg-transparent px-0 py-4 text-sm outline-none placeholder:text-[#625d51] focus:border-[#c9a84c]"
                      />

                      {errors.email && (
                        <p className={errorClass}>{errors.email}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-xs tracking-wider text-[#c9a84c]">
                      ENQUIRY TYPE
                    </label>

                    <select
                      name="subject"
                      value={form.subject}
                      onChange={handleChange}
                      className="w-full border-b border-[#c9a84c]/30 bg-[#100f0b] px-0 py-4 text-sm text-[#e9dfc9] outline-none focus:border-[#c9a84c]"
                    >
                      <option>General Enquiry</option>
                      <option>Order Support</option>
                      <option>Product Information</option>
                      <option>Business Enquiry</option>
                      <option>Other</option>
                    </select>

                    {errors.subject && (
                      <p className={errorClass}>{errors.subject}</p>
                    )}
                  </div>

                  <div>
                    <label className="mb-2 block text-xs tracking-wider text-[#c9a84c]">
                      YOUR MESSAGE
                    </label>

                    <textarea
                      required
                      rows={5}
                      name="message"
                      value={form.message}
                      onChange={handleChange}
                      placeholder="How can we help you?"
                      maxLength={5000}
                      className="w-full resize-none border-b border-[#c9a84c]/30 bg-transparent px-0 py-4 text-sm outline-none placeholder:text-[#625d51] focus:border-[#c9a84c]"
                    />

                    {errors.message && (
                      <p className={errorClass}>{errors.message}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full border border-[#c9a84c] bg-[#c9a84c] px-8 py-4 text-xs font-medium tracking-[0.25em] text-black transition hover:bg-transparent hover:text-[#d9b65a] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? "SUBMITTING..." : "SUBMIT ENQUIRY"}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
