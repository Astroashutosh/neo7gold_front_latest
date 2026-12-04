
"use client";

import { useState } from "react";
import {
  Star,
  CheckCircle,
  Image as ImageIcon,
  X,
} from "lucide-react";

type CustomerReview = {
  id: string;
  name: string;
  rating: number;
  ratingLabel?: string;
  date: string;
  productName?: string;
  text: string;
  verifiedPurchase?: boolean;
  image?: string | null;
  images?: string[];
};

type DistributionItem = {
  count: number;
  percentage: number;
};

type RatingDistribution = {
  five?: number | DistributionItem;
  four?: number | DistributionItem;
  three?: number | DistributionItem;
  two?: number | DistributionItem;
  one?: number | DistributionItem;
  "5"?: DistributionItem;
  "4"?: DistributionItem;
  "3"?: DistributionItem;
  "2"?: DistributionItem;
  "1"?: DistributionItem;
};

type ReviewSectionProps = {
  productId: string;
  productName: string;
  initialRating: number;
  initialReviewsCount: number;
  initialReviews: CustomerReview[];
  initialDistribution?: RatingDistribution;
};

const RATING_LABELS: Record<number, string> = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very Good",
  5: "Exceptional",
};

export default function ReviewSection({
  productName,
  initialRating,
  initialReviewsCount,
  initialReviews,
  initialDistribution,
}: ReviewSectionProps) {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  const reviews = Array.isArray(initialReviews)
    ? initialReviews
    : [];

  const ratingCount = initialReviewsCount || 0;
  const avgRating = initialRating || 0;

  const getDistribution = (star: number) => {
    const keys: Record<number, keyof RatingDistribution> = {
      5: "five",
      4: "four",
      3: "three",
      2: "two",
      1: "one",
    };

    const item =
      initialDistribution?.[String(star) as keyof RatingDistribution] ??
      initialDistribution?.[keys[star]];

    if (typeof item === "number") {
      return {
        count: 0,
        percentage: item,
      };
    }

    return {
      count: item?.count ?? 0,
      percentage: item?.percentage ?? 0,
    };
  };

  return (
    <section className="customer-reviews" id="customer-reviews">
      {/* HEADING */}
      <div className="reviews-heading">
        <span className="reviews-eyebrow">
          COLLECTOR IMPRESSIONS
        </span>

        <h2>
          Stories of elegance,
          <em> crafted to be remembered.</em>
        </h2>

        <p>
          Verified reviews and ratings from collectors who acquired this creation.
        </p>
      </div>

      {/* SUMMARY */}
      <div className="reviews-layout">
        <div className="reviews-summary">
          <div className="reviews-score">
            <strong>{avgRating.toFixed(1)}</strong>

            <div
              className="reviews-stars-row"
              aria-label={`${avgRating} out of 5 stars`}
            >
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  size={18}
                  className={
                    star <= Math.round(avgRating)
                      ? "star-gold"
                      : "star-gray"
                  }
                  fill={
                    star <= Math.round(avgRating)
                      ? "#d4af37"
                      : "none"
                  }
                />
              ))}
            </div>

            <small>
              {ratingCount} verified {ratingCount === 1 ? "review" : "reviews"}
            </small>
          </div>

          <div className="reviews-product">
            <span>REVIEWED CREATION</span>
            <strong>{productName}</strong>
          </div>
        </div>

        {/* ACTUAL RATING DISTRIBUTION */}
        <div className="reviews-distribution">
          <span className="distribution-title">
            RATING DISTRIBUTION
          </span>

          <div className="distribution-rows-wrap">
            {[5, 4, 3, 2, 1].map((star) => {
              const item = getDistribution(star);

              return (
                <div className="distribution-row" key={star}>
                  <span>{star} Stars</span>

                  <div className="distribution-track">
                    <i
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(0, item.percentage)
                        )}%`,
                      }}
                    />
                  </div>

                  <strong>{item.percentage}%</strong>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* APPROVED REVIEWS */}
      <div className="reviews-grid">
        {reviews.length > 0 ? (
          reviews.map((review) => {
            const rating = Math.min(
              5,
              Math.max(1, Number(review.rating) || 1)
            );

            const images = [
              ...(Array.isArray(review.images) ? review.images : []),
              ...(review.image ? [review.image] : []),
            ].filter(
              (image, index, array) =>
                typeof image === "string" &&
                image.trim() !== "" &&
                array.indexOf(image) === index
            );

            return (
              <article className="review-card" key={review.id}>
                {/* CUSTOMER + RATING */}
                <div className="review-card-top">
                  <div>
                    <strong>{review.name}</strong>
                    <span>{review.date}</span>
                  </div>

                  <div className="stars-cluster">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        size={14}
                        className={
                          star <= rating
                            ? "star-gold"
                            : "star-gray"
                        }
                        fill={
                          star <= rating
                            ? "#d4af37"
                            : "none"
                        }
                      />
                    ))}
                  </div>
                </div>

                {/* PRODUCT */}
                <span className="review-product">
                  {review.productName || productName}
                </span>

                {/* RATING LABEL */}
                <div
                  className="review-rating-label"
                  style={{
                    color: "#b18b35",
                    fontSize: "13px",
                    fontWeight: 600,
                    marginTop: "8px",
                    marginBottom: "10px",
                  }}
                >
                  {review.ratingLabel || RATING_LABELS[rating]}
                </div>

                {/* REVIEW TEXT */}
                <p>{review.text}</p>

                {/* CUSTOMER IMAGES */}
                {images.length > 0 && (
                  <div
                    className="review-images-gallery"
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "10px",
                      marginTop: "16px",
                    }}
                  >
                    {images.map((image, index) => (
                      <button
                        type="button"
                        key={`${review.id}-image-${index}`}
                        onClick={() => setSelectedImage(image)}
                        aria-label={`View customer review image ${index + 1}`}
                        style={{
                          width: "82px",
                          height: "82px",
                          padding: 0,
                          border: "1px solid rgba(212,175,55,0.35)",
                          borderRadius: "8px",
                          overflow: "hidden",
                          background: "#171717",
                          cursor: "pointer",
                        }}
                      >
                        <img
                          src={image}
                          alt={`Customer review ${index + 1}`}
                          loading="lazy"
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                          }}
                        />
                      </button>
                    ))}
                  </div>
                )}

                {/* VERIFIED PURCHASE */}
                {review.verifiedPurchase && (
                  <span className="review-verified">
                    <CheckCircle
                      size={12}
                      className="check-icon"
                    />
                    Verified Acquisition
                  </span>
                )}
              </article>
            );
          })
        ) : (
          <div
            className="reviews-empty-state"
            style={{
              width: "100%",
              textAlign: "center",
              padding: "45px 20px",
            }}
          >
            <ImageIcon
              size={32}
              style={{
                color: "#b18b35",
                margin: "0 auto 14px",
              }}
            />

            <h3>No approved reviews yet</h3>

            <p>
              Be the first to share your experience once a verified customer
              review is approved.
            </p>
          </div>
        )}
      </div>

      {/* IMAGE PREVIEW */}
      {selectedImage && (
        <div
          className="review-image-lightbox"
          onClick={() => setSelectedImage(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 99999,
            background: "rgba(0,0,0,0.92)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px",
          }}
        >
          <button
            type="button"
            onClick={() => setSelectedImage(null)}
            aria-label="Close image preview"
            style={{
              position: "absolute",
              top: "22px",
              right: "22px",
              border: 0,
              background: "transparent",
              color: "#fff",
              cursor: "pointer",
            }}
          >
            <X size={28} />
          </button>

          <img
            src={selectedImage}
            alt="Customer review full-size image"
            onClick={(event) => event.stopPropagation()}
            style={{
              maxWidth: "100%",
              maxHeight: "85vh",
              objectFit: "contain",
              borderRadius: "10px",
            }}
          />
        </div>
      )}
    </section>
  );
}
