"use client";

import Image from "next/image";
import { ArrowRight, MessageSquare } from "lucide-react";
import { useCustomerServiceChat } from "@/components/shop/use-customer-service-chat";
import type { Locale } from "@/app/i18n";

const shell = "mx-auto w-[min(1480px,calc(100%_-_56px))] max-[700px]:w-[calc(100%_-_32px)]";
const display = "font-display font-bold uppercase";

/** Set true when “Real people.” / titleOne should show again in the headline. */
const showTitleOne = false;

type Copy = {
  kicker: string;
  titleOne: string;
  titleTwo: string;
  body: string;
  cta: string;
  imageAlt: string;
};

export function LocalShopServiceBanner({ locale, copy }: { locale: Locale; copy: Copy }) {
  const { openDialog, dialog } = useCustomerServiceChat(locale);

  return (
    <>
      <section className={`${shell} scroll-mt-24 py-12 max-[700px]:py-9`} id="local-shop-service" aria-labelledby="local-shop-service-title">
        <article className="grid overflow-hidden rounded-2xl border border-foreground/12 bg-[#141414] text-foreground shadow-[0_24px_80px_rgba(0,0,0,.12)] dark:shadow-[0_24px_80px_rgba(0,0,0,.45)] max-[700px]:min-h-0 lg:min-h-[min(520px,72svh)] lg:grid-cols-[1.10fr_0.90fr]">
        <div className="relative h-full w-full max-[700px]:min-h-56 lg:min-h-56">
          <Image
            className="object-cover object-[center_22%]"
            src="/images/local-shop-service-banner.jpg"
            alt={copy.imageAlt}
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            priority={false}
          />
        </div>


          <div className="flex flex-col justify-center gap-5 border-b border-foreground/10 p-8 max-[700px]:gap-4 max-[700px]:p-6 lg:border-r lg:border-b-0 lg:p-10 lg:pl-10">
            <p className="text-[11px] font-black tracking-[.16em] text-brand uppercase">{copy.kicker}</p>
            <h2
              className={`${display} text-[clamp(52px,4.4vw,80px)] leading-[0.95] text-foreground max-[700px]:text-[32px] max-[700px]:leading-none`}
              id="local-shop-service-title"
            >
              {showTitleOne ? (
                <>
                  {copy.titleOne}
                  <br />
                </>
              ) : null}
              <span className={showTitleOne ? "text-foreground/88" : undefined}>{copy.titleTwo}</span>
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-foreground/50 lg:text-base max-[700px]:text-[13px] max-[700px]:leading-5">
              {copy.body}
            </p>
            <button
              className="inline-flex w-fit min-h-13 cursor-pointer items-center justify-center gap-3 border border-brand px-7 text-[11px] font-black tracking-[.04em] text-brand uppercase transition hover:bg-brand hover:text-black max-[700px]:min-h-12 max-[700px]:w-full max-[700px]:justify-between"
              type="button"
              onClick={openDialog}
            >
              <span className="inline-flex items-center gap-2">
                <MessageSquare size={16} />
                {copy.cta}
              </span>
              <ArrowRight size={16} />
            </button>
          </div>

          {/* <div className="relative min-h-56 w-full h-full bg-[#0d0e0e] lg:min-h-0">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgba(243,180,2,.12),transparent_55%)]" aria-hidden />
            <Image
              className="object-contain object-center p-6 drop-shadow-[0_20px_40px_rgba(0,0,0,.35)]"
              src="/images/local-shop-service-banner.jpg"
              alt={copy.imageAlt}
              fill
              // sizes="(max-width: 1024px) 100vw, 45vw"
            />
          </div> */}
          
        </article>
      </section>
      {dialog}
    </>
  );
}