"use client";
import React, { ChangeEvent, useState } from "react";
import Modal from "../custom/Modal";
import { Button } from "../ui/button";
import { Loader, Wand2, X } from "lucide-react";
import useModal from "@/app/hooks/useModal";
import { Input } from "../ui/input";
import { useForm } from "react-hook-form";
import FormErrors from "../custom/FormErrors";
import Image from "next/image";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";

const generateSchema = z.object({
  title: z.string().min(1, "Title is required"),
  content: z.string().optional(),
});

type GenerateSchema = z.infer<typeof generateSchema>;

type Props = {
  updatePresentations: () => void;
};

function ContentToSlidesModal({ updatePresentations }: Props) {
  const { isOpen, openModal, closeModal } = useModal();
  const [loading, setLoading] = useState(false);
  const [inputType, setInputType] = useState<"text" | "pdf">("text");
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<GenerateSchema>({
    resolver: zodResolver(generateSchema),
  });

  const formSubmit = async (formdata: GenerateSchema) => {
    if (inputType === "pdf" && !attachedFile) {
      toast.error("Please attach a PDF file");
      return;
    }
    if (inputType === "text" && (!formdata.content || formdata.content.trim() === "")) {
      toast.error("Please enter some text content");
      return;
    }

    setLoading(true);

    try {
      // 1. Send content to our new API to generate PDF slides
      const genFormData = new FormData();
      genFormData.append("title", formdata.title);
      if (inputType === "pdf" && attachedFile) {
        genFormData.append("file", attachedFile);
      } else if (formdata.content) {
        genFormData.append("content", formdata.content);
      }

      toast.loading("Reading content and generating slides...", { id: "generateSlides" });

      const genResponse = await fetch("/api/generate-slides", {
        method: "POST",
        body: genFormData,
      });

      if (!genResponse.ok) {
        throw new Error(genResponse.statusText);
      }

      // We receive a JSON containing base64 PDF and slides array
      const genData = await genResponse.json();
      
      const byteCharacters = atob(genData.pdfBase64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const pdfBlob = new Blob([byteArray], { type: "application/pdf" });

      const generatedFile = new File([pdfBlob], `${formdata.title}.pdf`, { type: "application/pdf" });

      toast.loading("Uploading generated presentation...", { id: "generateSlides" });

      // 2. Upload it sequentially to the existing file upload api
      const uploadFormData = new FormData();
      uploadFormData.append("title", formdata.title);
      uploadFormData.append("file", generatedFile);
      uploadFormData.append("name", formdata.title);
      uploadFormData.append("slides", JSON.stringify(genData.slides));

      const uploadResponse = await fetch("/api/file/upload", {
        method: "POST",
        body: uploadFormData,
      });

      if (!uploadResponse.ok) {
        throw new Error(uploadResponse.statusText);
      }

      const resData = await uploadResponse.json();

      toast.success("Generated and uploaded successfully!", { id: "generateSlides" });

      updatePresentations();
      handleClose();
      
      if (resData.data && resData.data.id) {
        router.push(`/dashboard/${resData.data.id}`);
      }

    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message, { id: "generateSlides" });
      } else {
        toast.error("Error generating presentation", { id: "generateSlides" });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setAttachedFile(null);
    setInputType("text");
    reset();
    closeModal();
  };

  const onFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = e.target.files[0];
      if (selectedFile && selectedFile.type === "application/pdf") {
        setAttachedFile(selectedFile);
      } else {
        toast.error("Please upload a PDF file");
        setAttachedFile(null);
      }
    }
  };

  return (
    <>
      <Button
        variant={"secondary"}
        aria-label="Generate from Content"
        onClick={openModal}
        className="relative border border-primary/20"
      >
        <Wand2 className="size-4 sm:size-6 text-primary" />
        <span className="overflow-hidden opacity-0 w-0 min-[400px]:opacity-100 min-[400px]:w-auto transition-all ease-in-out pl-2 text-primary">
          Generate from Content
        </span>
      </Button>
      <Modal isOpen={isOpen} handleClose={handleClose}>
        <form
          onSubmit={handleSubmit(formSubmit)}
          className="rounded-xl px-4 py-2 bg-background flex-col w-full min-w-60 max-w-md sm:w-2/4 sm:max-w-md max-h-[90vh] overflow-y-auto"
        >
          <div className="flex justify-between items-center gap-2 mb-4">
            <h2 className="text-base sm:text-lg font-medium flex items-center gap-2">
              <Wand2 className="size-5 text-primary" />
              Generate from Content
            </h2>
            <Button
              type="button"
              variant={"ghost"}
              className="rounded-full"
              size={"icon"}
              onClick={handleClose}
            >
              <X />
            </Button>
          </div>

          <div className="flex-col items-center">
            <div className="my-2">
              <label htmlFor="gen-title" className="text-sm font-medium">
                Presentation Title<sup className="text-red-500">*</sup>
              </label>
              <Input
                type="text"
                id="gen-title"
                className="mt-1 block"
                {...register("title")}
                disabled={loading}
              />
              {errors.title && <FormErrors message={errors.title.message || "This field is required"} />}
            </div>

            <div className="flex gap-4 my-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="inputType"
                  checked={inputType === "text"}
                  onChange={() => setInputType("text")}
                  disabled={loading}
                />
                <span className="text-sm">Paste Text</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="inputType"
                  checked={inputType === "pdf"}
                  onChange={() => setInputType("pdf")}
                  disabled={loading}
                />
                <span className="text-sm">Upload PDF</span>
              </label>
            </div>

            {inputType === "text" ? (
              <div className="my-2">
                <label htmlFor="content" className="text-sm text-muted-foreground block mb-1">
                  Paste your raw content below and Gemini will structure it into slides.
                </label>
                <textarea
                  id="content"
                  className="w-full min-h-[150px] p-2 rounded-md border border-input bg-background text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  placeholder="Paste your document, notes, or article here..."
                  {...register("content")}
                  disabled={loading}
                />
              </div>
            ) : (
              <div className="my-5">
                <label className="text-sm text-muted-foreground block mb-2">
                  Upload a PDF document. Gemini will extract content and turn it into slides.
                </label>
                <label
                  htmlFor="gen-pdf-file"
                  className={cn(
                    "block max-w-max font-medium text-white bg-primary p-2 rounded-lg hover:bg-primary/85 cursor-pointer transition-colors",
                    {
                      "bg-primary/40 hover:bg-primary/40 cursor-default text-muted-foreground":
                        loading,
                    }
                  )}
                >
                  Choose PDF file
                </label>
                <Input
                  type="file"
                  id="gen-pdf-file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={onFileChange}
                  disabled={loading}
                />
                {attachedFile && (
                  <div className="w-full py-2 px-4 flex justify-between items-center my-2 rounded-lg border border-dotted border-gray-300">
                    <div className="col-span-1">
                      <Image src="/pdf.svg" alt="pdf icon" width={28} height={28} />
                    </div>
                    <div className="col-span-2 min-w-0 flex-shrink-1 flex-grow-0">
                      <span className="text-sm text-muted-foreground block whitespace-nowrap overflow-hidden overflow-ellipsis ">
                        {attachedFile.name}
                      </span>
                    </div>
                    <Button
                      variant={"ghost"}
                      size={"icon"}
                      className="col-span-1"
                      onClick={() => setAttachedFile(null)}
                      disabled={loading}
                      type="button"
                    >
                      <X size={20} />
                    </Button>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-center mt-6 mb-2">
              <Button
                variant={"default"}
                type="submit"
                disabled={loading}
                className="w-full"
              >
                {!loading ? <Wand2 className="size-4 mr-2" /> : <Loader className="size-4 mr-2 animate-spin" />}
                <span>{loading ? "Generating..." : "Generate Presentation"}</span>
              </Button>
            </div>
          </div>
        </form>
      </Modal>
    </>
  );
}

export default ContentToSlidesModal;
