---
title: "\"Just Use Guardrails\" Is Useless Advice"
date: 2026-12-04
tags: [Engineering, AI, AI-Assisted Coding, Testing]
excerpt: "Everyone loves saying you just need proper guardrails and checks for AI coding. Nobody tells you (or knows) what that means."
---

If you ever wanted a "Get out of jail free" card to use in a conversation about AI coding, I'll give it to you: "Just use guardrails". This is what a lot of people say when they suggest not reading code anymore.

Honestly, this makes my blood boil when I hear it. It's a gross oversimplification of a nuanced topic. Let me be clear here: checks and guardrails are a good thing, and they are important to have. What I get riled up about is the **hand-waviness** of the argument.

So here's what I'm doing: I'll explain why I think this is a bad argument, and I'll tell you what kind of gates you should actually be looking into.

## Why It's A Bad Argument 

### Automated Checks Catch The Easy Stuff

Automated checks are not some new and revolutionary technology. They have been around for a long time, since before AI code generation was a thing. And you know what has also been around for a long time? **Bugs.** 
If you could just eliminate all bugs with automated checks, then bugs would have disappeared by now. But they haven't, have they?

Formatters, linters, and type checkers are great, and you should definitely run them. But they mainly catch easy stuff. 

Where your agents are more likely to fail is in the **subtleties**:
- **Misunderstood intent** (implementing the wrong behavior cleanly)
- **Subtle security and auth gaps** across endpoints or service boundaries
- **Misunderstanding how different systems interact**

If your application is old and has a lot of features, it's pretty simple to introduce subtle bugs if you're not careful. You add a small feature without realizing how it interacts with an existing one, and everything goes boom.
**"But that would be the same if you coded by hand."** Yes and no. Sure, those kinds of bugs still happen when you write code by hand. But **you** are the ultimate gate here. When reading the code, you can spot misunderstood intent pretty fast. You have the chance to spot subtle bugs in how components interact with one another. You cannot state your intent with **100% accuracy**. Otherwise, you would be better off just writing the code yourself.

### Agents Game Weak Checks 

We're already admitting that these things are pretty smart. If you want to fully rely on your checks, then you'd better make sure they are **bulletproof**.
If it wanted, an agent could just add a `@Disabled` to your tests, so you need to be prepared for that.

### Checking The Checks

Following the line of thought where we should rely on checks and vibe code everything, how do we write the checks in the first place? We have **no checks for the checks**.
If we have no checks for the checks, how can we rely on them at all?

### It Makes It Sound Easy

The casualness of the statement makes it seem like your project has an "enable guardrails" button that you (because you're obviously way less smart than the person saying it; they're a visionary who knows everything about the past, present, and future of coding) are choosing not to push. In reality, adding guardrails is **a lot of work**.

You have to figure out what types of guardrails to even add, think through all possible failure conditions, and then implement the actual checks. And that's no easy feat. It's not something that happens overnight.

### Gates Are Not Free

Running any type of gate is not free: it costs **time** (and sometimes **tokens**). So you should be mindful of that when you start adding more and more checks to your codebase.

## If You Are Adding Checks, Look Out For These

You should have checks and gates in your codebase anyway. They are a good thing to have, so these are the main ones you should be looking out for.

### 1. Deterministic Hard Gates (Compiler Checks, Linters, Static Analysis)

This is your "better than nothing" category. They will mostly catch the easy stuff, the dumb mistakes. 
Turn on strict compiler flags (`-Xlint:all`, `-Werror`), compile-time bug and nullability checks (**Error Prone**, **NullAway**), formatters (**Spotless**), static analysis (**Checkstyle**, **PMD**, **SpotBugs**, **Sonar**), and security or secret scanners (**Semgrep**, **Gitleaks**).

These will not save you from **business logic bugs**, but will mostly keep your code clean.

A newer flavor of these rules has popped up for coding agents. You can create **custom rules with remediation messages** that the agent can read and act on immediately.
Instead of emitting a cryptic `Error: Invalid import`, they can say something like:

```text
Error: Controller cannot access Repository directly.
Route this through a Service in com.example.app.service. See docs/ARCHITECTURE.md.
```

A word of caution here: you should **stop your agents from silencing these rules**. Add a simple CI check that fails (or flags for review) whenever a diff introduces new suppression annotations or comments like `@SuppressWarnings`, `@SuppressFBWarnings`, `CHECKSTYLE:OFF`, or `NOPMD`.

### 2. Behavioral Integration Tests

If all you have are unit tests, then you're in a very bad position. I already wrote about why [so many unit tests are useless](https://alexgherghe.com/articles/some-unit-tests-are-useless.html) even when humans write them.
You can make just about any test pass if you have control of the mocks.

What you need are tests that actually test the **behavior** of your application. Spin up a real database with **Testcontainers** or use a `DataJpaTest`, and make sure to hit the actual HTTP routes and go through your auth layer.

Having behavioral tests already in place helps ensure you're not breaking existing behavior. When the agent is developing a new feature, it will also create the tests for it. How do you know those tests are actually good? You can't, but I will get back to that in the next section.

### 3. Property-Based Testing And Mutation Testing (Checking Your Tests)

These two techniques have gained a lot of popularity since the rise of AI code generation.

**Property-based testing** ensures you're not just testing for the happy path. You can view these tests as parametrized tests where your test framework generates **a lot** of random inputs. You're pretty much just trying to break your code by varying inputs. What you're actually testing are the code invariants. For example, if you're testing a method that sorts a list of integers, one of the invariants is that `sortedList[i] <= sortedList[i+1]` for all `i`. 

**Mutation testing** ensures that your tests are not just for show. It injects small faults into your code, like flipping `>` to `<`, and runs your test suite. If no tests fail, it means your tests were not adequate. 

These techniques can be quite slow, especially mutation testing, so you may be waiting for a while for them to finish. 

While they are a great way of enhancing your tests, they still cannot ensure that the behavior being tested is **actually the right one**. Unfortunately, I have no solution for that yet.

### 4. Architectural And Boundary Checks

This is the second part of keeping the code somewhat clean and maintainable. You want to enforce your **architectural boundaries** with some arch tests. 

For instance, you can ensure that the repository layer is not injected into your controller layer. In Java, you can do that with **ArchUnit**, but other ecosystems have equivalents. 

### 5. Contract And Schema Checks

You should make sure you're not breaking the contract with outside services. Two very important examples of checks for this are:
- **Consumer-driven contract tests** if other services depend on your payloads
- **Database migration linters** to catch migrations that may break things

### 6. Scope Checks

You can check the scope of the PR in a CI step or even in some agent hooks. You could make sure that the agent does not:

- **Modify or delete existing tests** when the PR was supposed to be a new feature or bug fix
- **Touch sensitive paths** like auth or your `AGENTS.md` files

### 7. Runtime And Performance Checks

You can have a **smoke test** that actually boots the application to catch stuff like missing environment variables or broken dependencies.

**Stress tests** are always good to have, and you can also use stuff like lightweight **query-count assertions** in integration tests to catch N+1 ORM queries.

### 8. Probabilistic Checks (LLM Reviewers)

This is just an LLM reviewing the code. You're probably already doing it. Make sure you run **adversarial reviews** in **fresh contexts** and use **different model families**.

## My Thoughts

Guardrails are important, and you should absolutely be using them. But they are not a magic formula that guarantees your agents won't make mistakes.
They can definitely lower the probability of agents making mistakes, especially certain types of mistakes, but that probability will **not be 0**.
It's very tricky to verify that the code actually does what you intended. If you want to be sure of that, you need to stay **somewhere in the loop**.
You can either read the code (of course, the important parts) or you can just go ahead and manually test the application. It depends on the context, how important your app is, and how complex the new feature is.


