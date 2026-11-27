---
title: "The Illusion of Competence"
date: 2026-11-27
tags: [Engineering, Learning, AI, Productivity]
excerpt: "Watching a tutorial, approving an AI-generated design, or reading a root cause summary all feel like understanding. Until you actually have to do it yourself."
---

## Observing Is Not Learning

Some of life's lessons need to be learned the hard way. Many things seem straightforward until you actually try to do them yourself. This clicked for me in college when I was reading up on some problems for math class. They seemed easy to solve when you read the solution. And yet, in an exam, facing the real thing, you realize that you're not actually able to solve that problem from scratch.

For me, this is the same with stuff like online courses. You watch videos of someone building with X technology and it all makes perfect sense until you actually try to do it yourself. You don't even know where to start.

This builds an **illusion of competence** that can come back to bite you in the most unexpected moments.

I find that there is a great difference between observing and learning. I'm no psychologist, but it comes down to mixing up **recognition** with **recall**. Reading a clean solution feels easy because you recognize each step, so your brain tricks you into thinking you actually know it.

You're learning very little while observing others do stuff. I generally say that "you have to hit your head against the thing for a while to properly get it". I've heard other people call this **productive struggle** and I think it's a great name for it. When you actually wrestle with a concept like that, you remember it much better.

## AI Poured Gasoline On This

Why am I writing about this now? Being aware of this effect has always been important, sure. However, the latest trends in our industry are just pouring gasoline on the fire.

We used to be forced to go down in the trenches of our projects. However bruised and battered we came out, we usually came out knowing our stuff. Now we tend to take on the role of **orchestrator**, directing agents that do the actual work. This happens for both implementing and debugging.

Whenever you implement something new, the agent gives you the design, you sign it off and it gets implemented. You feel like you understand it, but you're probably not going to remember any of it. Debugging is even trickier, because chasing down an elusive issue used to be the number one way of learning new things, both about your code and about libraries, frameworks and infra. Now the AI may tell you what the root cause was, and chances are you won't remember much of it in a few months' time. On top of that, there's no deeper insight or understanding gained in the process.

## The Compounding Effect

We've all heard about tech debt and know why it's a problem. A new kind of debt popped up onto the scene and its name is **understanding debt**. Learning less and less about how new features work compounds over time.

You can end up in a place where the designs proposed by the agent make less sense simply because you no longer know your own codebase well enough. Extrapolating a bit, the point where you won't be able to understand the designs or the code at all is not that far.

## Common Rebuttals

**"But we won't need to understand the code anymore."** Some engineers talk about how we'll eventually work at a different layer of abstraction altogether. That may be true 2, 5, or 10 years from now, but it just so happens that we're living in the present, not the future. We need to find a way to be productive right now.

**"You're doing it wrong."** The past few years have been filled with people telling everyone that they're emperors commanding grand armies of agents that fulfill their every wish and desire. They have the best agentic workflows and the best AI tools and they **know how to use them** (with an implied condescending "unlike you"). I'm not even going to argue whether they do or don't, I'm sure some of them actually do have awesome workflows. However, I'm also sure that they haven't defeated basic human psychology either.

**"Why keep it in my head? I can just ask the AI to explain it."** On-demand explanations are great for quick questions, like figuring out what a specific helper function does. The problem is that you can't really sanity-check the AI's answers or spot when it's missing the bigger picture if you don't have your own mental model of how the system fits together. When the AI gets stuck going in circles on a weird bug, asking it to explain the code again usually doesn't get you unstuck.

**"I don't care" / "I don't have time."** Not taking any stance on this issue is also a stance. Completely ignoring it will not make it go away, and we can draw a parallel to what happens when you ignore tech debt: you move quicker for a while, until you don't. Then it becomes very hard to move at all, and your systems become very fragile, with every change potentially breaking something.

## What Do We Do About It?

No problem this complex has a silver bullet solution. What I do have is a general direction. Upon thinking about this for a while, I arrived at the conclusion that the solution is **hitting the gym**.

Let me explain this. I'm sure that if I were teleported back in time to when my grandparents were young and told someone that in 2026 we're doing physical labor (going to the gym) for free, they would have called me insane. The industrialization and urbanization of the world removed the need to do any physical labor for a significant portion of people. As it turned out, sitting at a desk all day every day and not doing any exercise was not exactly healthy. So people started to exercise **on purpose** by going to the gym or running (which I believe would have been equally insane for a person living in a village 100 years ago) and so on. Exercising is not exactly pleasant for most people, but it still gets done due to the health benefits and the sense of achievement.

I went down this rabbit hole just to draw a parallel to what may happen in our industry. We will probably need to **challenge ourselves on purpose**. Not because we want to reject AI and do everything the hard way, just like people don't go to the gym to learn how to plow a field, but to keep our engineering instincts sharp. Read the code, go check all the usages of a method and perhaps even write some code from time to time.

In the long term, I agree that we will probably be moving to a higher level of abstraction. But there's no use preparing for an uncertain future when you can take things one step at a time. Going back to technical debt, this is very similar to how we deal with it. We sacrifice some time, some speed and some comfort to properly maintain our codebase, so we can keep moving fast in the future.

How to actually do this depends on a case-by-case basis and you need to find your own rhythm. Maybe you introduce an extra step where you try to come up with a design before the LLM. Maybe you choose a day to write code by hand. Maybe you go back to the days where you directed the agent at a **method-level** and not a **system-level** from time to time.

## Wrapping Up

This is a pretty philosophical topic and there's no clear right or wrong answer. We're all just making our best educated guesses and hoping for the best. My main point is that we should be aware of this phenomenon and from time to time we should challenge ourselves to make sure our brain is not tricking us into believing we know things we don't.
