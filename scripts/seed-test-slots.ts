// Explicit test data only: never seed a live-key environment or the main venue database.
import {getDb} from "../src/lib/server/db";
import {createSlots} from "../src/lib/server/booking-store";
import {getTodayInKolkata,toISODate,addDays} from "../src/lib/date-utils";
if(!process.env.RAZORPAY_KEY_ID?.startsWith("rzp_test_")||!process.env.CLUB7_DB_PATH?.includes("backend-test"))throw new Error("Use the isolated backend-test database and Razorpay test key.");
const admin=getDb().prepare("SELECT id FROM admins WHERE email=?").get("test-admin@club7.example") as {id:string}|undefined;
if(!admin)throw new Error("Create the test administrator first.");
const day=toISODate(addDays(getTodayInKolkata(),1));
for(const [sport,resource,start,end] of [["cricket","TEST Turf A","18:00","19:00"],["football","TEST Turf A","19:00","20:00"],["pickleball","TEST Pickleball Court","18:00","20:00"]]){
 console.log(sport,createSlots({sport,resource,from:day,to:day,start,end,duration:60,pricePaise:10000,maxPeople:14,weekdays:[0,1,2,3,4,5,6]},admin.id));
}
console.log("Test-only slots published for",day,"at sample ₹100 rates. These are not venue prices.");
