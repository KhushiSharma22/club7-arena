export type CafeItem = {id:string;name:string;category:string;description:string;diet:'veg'|'egg'|'nonveg';pricePaise:number;available:boolean;version:number;sortOrder:number;deletedAt:number|null};
export type CafeLine = {itemId:string;name:string;category:string;quantity:number;unitPricePaise:number;totalPaise:number};
export type CafeSelection = {itemId:string;quantity:number;version:number};
export type CafeSummary = {lines:CafeLine[];totalPaise:number;serveAt:number;notes:string;kitchenStatus:string};
export type CafeOrder = CafeSummary & {bookingId:string;version:number;createdAt:number;name:string;phone:string;email:string;people:number;resource:string;sport:string;startsAt:number;endsAt:number;bookingStatus:string;paymentStatus:string;paymentReview:number;refundedPaise:number;bookingTotalPaise:number;refundState:string|null;cancellationRefundPaise:number|null};
export const CAFE_STATES = ['queued','preparing','ready','served'] as const;
