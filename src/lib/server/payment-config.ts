import { ApiError } from "./http";
export function paymentConfig() {
  const keyId=process.env.RAZORPAY_KEY_ID, secret=process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !secret) throw new ApiError(503,"Online payment is not configured. Please contact Club 7.");
  if (!/^rzp_(test|live)_[a-zA-Z0-9]+$/.test(keyId)) throw new ApiError(503,"Payment key configuration is invalid.");
  if (!keyId.startsWith("rzp_test_") && process.env.RAZORPAY_ALLOW_LIVE !== "true") throw new ApiError(503,"Live payments are disabled.");
  return {keyId,secret,testMode:keyId.startsWith("rzp_test_")};
}
