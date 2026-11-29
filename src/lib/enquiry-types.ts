export const enquiryTypes=["birthday","corporate","tournament","academy","booking","event"] as const;
export type EnquiryType=typeof enquiryTypes[number];
export const enquiryStatuses=["new","contacted","in_progress","closed","spam"] as const;
export type EnquiryStatus=typeof enquiryStatuses[number];
export type Enquiry={id:string;type:EnquiryType;name:string;phone:string;email:string;preferredDate:string;details:Record<string,string|number>;status:EnquiryStatus;followUpAt?:number|null;staffNotes:string;createdAt:number;updatedAt:number};
export const enquiryLabels:Record<EnquiryType,string>={birthday:"Birthday",corporate:"Corporate / team day",tournament:"Tournament",academy:"Academy / coaching",booking:"Slot enquiry",event:"Event enquiry"};
