import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Razorpay from "razorpay";
import { PrismaClient } from "@prisma/client";
import { answerDoubt } from "./aiEngine.js";

dotenv.config();
const app = express();
const prisma = new PrismaClient();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "2mb" }));

const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || "dev-secret";

const sign = (user) => jwt.sign({ id: user.id, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: "7d" });

async function auth(req,res,next) {
  try {
    const token = req.headers.authorization?.replace("Bearer ","");
    if (!token) return res.status(401).json({message:"Authentication required"});
    req.auth = jwt.verify(token, JWT_SECRET);
    next();
  } catch { res.status(401).json({message:"Invalid or expired token"}); }
}
function role(...roles){ return (req,res,next)=>roles.includes(req.auth?.role) ? next() : res.status(403).json({message:"Forbidden"}); }

app.get("/api/health",(req,res)=>res.json({ok:true,service:"Glorious Academy API"}));

app.post("/api/auth/register", async (req,res)=>{
  try {
    const {name,email,password,className,board} = req.body;
    if (!name || !email || !password) return res.status(400).json({message:"Name, email and password are required"});
    const exists = await prisma.user.findUnique({where:{email}});
    if (exists) {
      const match = await bcrypt.compare(password, exists.passwordHash);
      if (match) {
        return res.json({token:sign(exists),user:{id:exists.id,name:exists.name,email:exists.email,role:exists.role,className:exists.className,board:exists.board}});
      }
      return res.status(409).json({message:"Email already registered"});
    }
    const passwordHash = await bcrypt.hash(password,12);
    const user = await prisma.user.create({data:{name,email,passwordHash,className:className||"Class 12",board:board||null}});
    res.status(201).json({token:sign(user),user:{id:user.id,name:user.name,email:user.email,role:user.role,className:user.className,board:user.board}});
  } catch(e){ res.status(500).json({message:"Registration failed",error:e.message}); }
});

app.post("/api/auth/login", async (req,res)=>{
  try {
    const {email,password}=req.body;
    const user=await prisma.user.findUnique({where:{email}});
    if (!user || !(await bcrypt.compare(password,user.passwordHash))) return res.status(401).json({message:"Invalid email or password"});
    res.json({token:sign(user),user:{id:user.id,name:user.name,email:user.email,role:user.role,className:user.className,board:user.board}});
  } catch(e){ res.status(500).json({message:"Login failed",error:e.message}); }
});

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

app.get("/api/me",auth,wrap(async(req,res)=>{
  const user=await prisma.user.findUnique({where:{id:req.auth.id},select:{id:true,name:true,email:true,role:true,className:true,board:true,photoUrl:true}});
  res.json(user);
}));

app.get("/api/courses",wrap(async(req,res)=>{
  const courses=await prisma.course.findMany({include:{teacher:{select:{name:true}},chapters:{include:{lectures:true,pdfs:true,quizzes:true}}}});
  res.json(courses);
}));

app.post("/api/courses",auth,wrap(async(req,res)=>{
  const {title,subject,board,description,price,isPremium}=req.body;
  const course=await prisma.course.create({data:{
    title,
    subject: subject || "General",
    board: board || "CBSE",
    description: description || "",
    price: Number(price) || 0,
    isPremium: Boolean(isPremium),
    teacherId: req.auth.id
  }});
  res.status(201).json(course);
}));

app.delete("/api/courses/:id",auth,wrap(async(req,res)=>{
  const id=Number(req.params.id);
  await prisma.enrollment.deleteMany({where:{courseId:id}}).catch(()=>{});
  const chapters=await prisma.chapter.findMany({where:{courseId:id},select:{id:true}});
  const chapterIds=chapters.map(c=>c.id);
  if(chapterIds.length>0){
    await prisma.lecture.deleteMany({where:{chapterId:{in:chapterIds}}}).catch(()=>{});
    await prisma.pdfNote.deleteMany({where:{chapterId:{in:chapterIds}}}).catch(()=>{});
    await prisma.quiz.deleteMany({where:{chapterId:{in:chapterIds}}}).catch(()=>{});
    await prisma.chapter.deleteMany({where:{courseId:id}}).catch(()=>{});
  }
  await prisma.course.delete({where:{id}}).catch(()=>{});
  res.json({success:true,id});
}));

app.post("/api/enrollments",auth,wrap(async(req,res)=>{
  const courseId=Number(req.body.courseId);
  const enrollment=await prisma.enrollment.upsert({
    where:{userId_courseId:{userId:req.auth.id,courseId}},
    update:{},
    create:{userId:req.auth.id,courseId}
  });
  res.json(enrollment);
}));

app.get("/api/my/progress",auth,wrap(async(req,res)=>{
  const [enrollments,progress,quizResults]=await Promise.all([
    prisma.enrollment.findMany({where:{userId:req.auth.id},include:{course:true}}),
    prisma.progress.findMany({where:{userId:req.auth.id},include:{lecture:true}}),
    prisma.quizResult.findMany({where:{userId:req.auth.id},include:{quiz:true},orderBy:{createdAt:"desc"}})
  ]);
  res.json({enrollments,progress,quizResults});
}));

app.post("/api/progress",auth,wrap(async(req,res)=>{
  const {lectureId,watched,completed}=req.body;
  const item=await prisma.progress.upsert({
    where:{userId_lectureId:{userId:req.auth.id,lectureId:Number(lectureId)}},
    update:{watched:Number(watched)||0,completed:Boolean(completed)},
    create:{userId:req.auth.id,lectureId:Number(lectureId),watched:Number(watched)||0,completed:Boolean(completed)}
  });
  res.json(item);
}));

app.get("/api/live",wrap(async(req,res)=>res.json(await prisma.liveClass.findMany({include:{teacher:{select:{name:true}}},orderBy:{startAt:"asc"}}))));

app.post("/api/live",auth,role("TEACHER","ADMIN"),wrap(async(req,res)=>{
  const item=await prisma.liveClass.create({data:{title:req.body.title,teacherId:req.auth.id,startAt:new Date(req.body.startAt),meetingUrl:req.body.meetingUrl}});
  res.status(201).json(item);
}));

app.get("/api/notifications",auth,wrap(async(req,res)=>res.json(await prisma.notification.findMany({where:{userId:req.auth.id},orderBy:{createdAt:"desc"}}))));

app.post("/api/ai/chat",auth,wrap(async(req,res)=>{
  const message=String(req.body.message||"").trim();
  const subject=String(req.body.subject||"General");
  const customApiKey=String(req.headers["x-gemini-key"] || req.body.apiKey || "").trim();
  if (!message) return res.status(400).json({message:"Message required"});
  const reply = await answerDoubt(message, subject, customApiKey);
  res.json({reply});
}));


app.post("/api/payments/order",auth,wrap(async(req,res)=>{
  const amount=Math.round(Number(req.body.amount||499)*100);
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    return res.json({demo:true,orderId:`demo_order_${Date.now()}`,amount,currency:"INR",keyId:"demo"});
  }
  const razorpay=new Razorpay({key_id:process.env.RAZORPAY_KEY_ID,key_secret:process.env.RAZORPAY_KEY_SECRET});
  const order=await razorpay.orders.create({amount,currency:"INR",receipt:`ga_${req.auth.id}_${Date.now()}`});
  await prisma.payment.create({data:{userId:req.auth.id,amount:amount/100,provider:"razorpay",orderId:order.id}});
  res.json({demo:false,...order,keyId:process.env.RAZORPAY_KEY_ID});
}));

let upiPaymentSettings = {
  upiId: "gloriousacademy@upi",
  payeeName: "Glorious Academy",
  customQrUrl: "",
  qrMode: "auto",
  supportContact: "+91 98765 43210",
  instructions: "Scan the QR code using any UPI app (Google Pay, PhonePe, Paytm, BHIM, Cred). Enter your 12-digit UTR / Reference ID after payment to instantly activate your plan."
};

app.get("/api/payments/settings", wrap(async (req, res) => {
  res.json(upiPaymentSettings);
}));

app.post("/api/payments/settings", auth, role("ADMIN"), wrap(async (req, res) => {
  upiPaymentSettings = { ...upiPaymentSettings, ...req.body };
  res.json({ success: true, settings: upiPaymentSettings });
}));

app.get("/api/payments/history", auth, wrap(async (req, res) => {
  const where = req.auth.role === "ADMIN" ? {} : { userId: req.auth.id };
  const history = await prisma.payment.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 30,
    include: { user: { select: { id: true, name: true, email: true } } }
  });
  res.json(history);
}));

app.post("/api/payments/confirm",auth,wrap(async(req,res)=>{
  const {orderId,paymentId,amount,plan,provider}=req.body;
  const numAmount = Number(amount) || (plan === "Pro" ? 999 : 499);
  await prisma.payment.create({
    data: {
      userId: req.auth.id,
      amount: numAmount,
      provider: provider || "upi_qr",
      orderId: String(orderId || `order_${Date.now()}`),
      paymentId: String(paymentId || `pay_${Date.now()}`),
      status: "SUCCESS"
    }
  }).catch(async () => {
    if (orderId) {
      await prisma.payment.updateMany({where:{userId:req.auth.id,orderId:String(orderId)},data:{paymentId:String(paymentId),status:"SUCCESS"}}).catch(()=>{});
    }
  });
  const expiry=new Date(); expiry.setMonth(expiry.getMonth()+1);
  const sub=await prisma.subscription.create({data:{userId:req.auth.id,plan:plan||"Premium",expiresAt:expiry}});
  res.json({success:true,subscription:sub});
}));

app.get("/api/admin/stats",auth,role("ADMIN"),wrap(async(req,res)=>{
  const [students,teachers,courses,payments,subs]=await Promise.all([
    prisma.user.count({where:{role:"STUDENT"}}),
    prisma.user.count({where:{role:"TEACHER"}}),
    prisma.course.count(),
    prisma.payment.aggregate({where:{status:"SUCCESS"},_sum:{amount:true}}),
    prisma.subscription.count({where:{status:"ACTIVE"}})
  ]);
  res.json({students,teachers,courses,revenue:payments._sum.amount||0,subscriptions:subs});
}));

app.use((err,req,res,next)=>{ console.error(err); res.status(500).json({message:"Server error", error: err.message}); });
app.listen(PORT,()=>console.log(`Glorious Academy API running on http://localhost:${PORT}`));