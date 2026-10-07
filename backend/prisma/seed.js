import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
const prisma = new PrismaClient();

const run = async () => {
  const passwordHash = await bcrypt.hash("Admin@123",12);
  const admin = await prisma.user.upsert({
    where:{email:"admin@gloriousacademy.com"},
    update:{},
    create:{name:"Glorious Admin",email:"admin@gloriousacademy.com",passwordHash,role:"ADMIN"}
  });
  const teacher = await prisma.user.upsert({
    where:{email:"teacher@gloriousacademy.com"},
    update:{},
    create:{name:"Demo Teacher",email:"teacher@gloriousacademy.com",passwordHash,role:"TEACHER"}
  });

  const data=[
    ["Class 10 Mathematics","Mathematics","CBSE",999,false],
    ["Class 12 Physics","Physics","GSEB",1299,true],
    ["Class 12 Economics","Economics","CBSE",899,false],
    ["Class 11 English","English","CBSE",699,false]
  ];
  for(const [title,subject,board,price,isPremium] of data){
    const c=await prisma.course.create({data:{title,subject,board,price,isPremium,teacherId:teacher.id}});
    const ch=await prisma.chapter.create({data:{courseId:c.id,title:"Chapter 1 - Introduction",sortOrder:1}});
    await prisma.lecture.create({data:{chapterId:ch.id,title:"Introduction Lecture",videoUrl:"https://example.com/video.mp4",durationMin:30}});
    await prisma.pdfNote.create({data:{chapterId:ch.id,title:`${subject} Notes`,fileUrl:"https://example.com/notes.pdf",isPremium}});
    const q=await prisma.quiz.create({data:{chapterId:ch.id,title:`${subject} Chapter Quiz`,duration:20}});
    await prisma.question.create({data:{quizId:q.id,text:"Demo question",options:["Option A","Option B","Option C","Option D"],answer:"Option A"}});
  }
  console.log("Seed completed. Admin: admin@gloriousacademy.com / Admin@123");
};
run().catch(console.error).finally(()=>prisma.$disconnect());