import React, {useState} from 'react';
import {motion, AnimatePresence} from 'framer-motion';
import {Mail, MapPin, Clock, X, CheckCircle2, Send} from 'lucide-react';

export default function Contact(){
  const [form,setForm]=useState({name:'',email:'',topic:'',message:''});
  const [status,setStatus]=useState('');
  const update=(e)=>setForm({...form,[e.target.name]:e.target.value});
  const submit=(e)=>{e.preventDefault();setStatus('success');};
  return <main className="page-shell contact-page">
    <header className="dark-hero contact-hero"><span className="eyebrow">Get in Touch</span><h1>Contact us</h1><p>We read every message. Tell us what's on your mind.</p></header>
    <section className="contact-layout">
      <motion.article className="contact-info" initial={{opacity:0,y:18}} animate={{opacity:1,y:0}} transition={{duration:.5}}>
        <div className="mail-art" aria-hidden="true"><div className="mail-bubble">•••</div><Mail size={90} strokeWidth={1.5}/><span className="mail-paper">≡<br/>≡</span></div>
        <h2>Let's Start a Conversation</h2>
        <p>Questions, feedback, a skill you’d love to see on campus, or a problem to report. Tell us and a real person will answer.</p>
        <a className="contact-line" href="mailto:privacy@learn&share.example"><Mail/>privacy@learn&share.example</a>
        <div className="contact-line"><MapPin/>Dhaka, Bangladesh</div>
        <div className="contact-line"><Clock/>Support hours Sun–Thu, 10:00–18:00 (BST)</div>
      </motion.article>
      <motion.form className="contact-form" onSubmit={submit} initial={{opacity:0,y:18}} animate={{opacity:1,y:0}} transition={{delay:.1,duration:.5}}>
        <div className="form-row"><label>Name<input name="name" value={form.name} onChange={update} placeholder="Enter your name" required/></label><label>Student Email<input name="email" type="email" value={form.email} onChange={update} placeholder="Enter your email" required/></label></div>
        <label>What’s this about?<select name="topic" value={form.topic} onChange={update} required><option value="">Select your topic</option><option>General question</option><option>Skill suggestion</option><option>Feedback</option><option>Report a problem</option><option>Account support</option></select></label>
        <label>Message<textarea name="message" value={form.message} onChange={update} placeholder="Write Message here" rows="4" required/></label>
        <button className="submit-btn" type="submit">Submit <Send size={15}/></button>
        <AnimatePresence>{status==='success'&&<motion.div className="form-success" initial={{opacity:0,height:0}} animate={{opacity:1,height:'auto'}} exit={{opacity:0}}><CheckCircle2 size={18}/> Thanks, {form.name}! Your message is ready. This frontend demo does not send or store it.</motion.div>}</AnimatePresence>
      </motion.form>
    </section>
  </main>
}
