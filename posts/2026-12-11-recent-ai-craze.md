---
title: "Is ECC Done? A grounded perspective on the recent cryptography craze"
date: 2026-12-11
tags: [Security, Cryptography, ECC, AI]
excerpt: "Untangling the recent cryptography panic: what actually happened to Elliptic Curve Cryptography, what's at risk, and whether you need to worry yet."
---

Recently, there has been a media frenzy going on around the topic of cryptography. There have been multiple things happening in parallel and a lot of vague announcements and suppositions that left everyone wondering what is going on. As a result, a lot of engineers are confused with regards to what's actually happening, what is affected and if there are any imminent dangers. 

In this article, I'll try to untangle this mess and give you the answers to what we know, what people are assuming, what's affected and what you should be doing about it. 

## The Timeline

Most of the chaos happened because there are actually **multiple stories happening close together** that people are conflating. 

<div class="timeline">
  <div class="timeline__group">
    <span class="timeline__date">Nov 26–29</span>
    <div class="timeline__events">
      <div class="timeline__card">
        <p>A lot of rumors started circulating on social media (particularly X) that <strong>RSA-2048 was cracked</strong>. It's not clear to me what these were founded on, but even Elon Musk replied to a post saying "I've heard this from a few people.". Up until now, we have <strong>no evidence or official claims</strong> that a vulnerability has been found in RSA-2048.</p>
      </div>
    </div>
  </div>

  <div class="timeline__group">
    <span class="timeline__date">Nov 30</span>
    <div class="timeline__events">
      <div class="timeline__card">
        <p>Anthropic published some papers around lattice based cryptography. In my view, this was <strong>blown way out of proportion</strong>. Lattice based cryptography is the base of post quantum cryptography. They found a quasi-polynomial time quantum algorithm for the structured lattice problems underlying ML-KEM and ML-DSA. The thing is that this algorithm only improves attacks on very large keys, way larger than what current implementations use. On regular-sized keys, it's actually <strong>slower</strong> than current attack algorithms. This poses <strong>absolutely no threat</strong> to anything in the real world. The cost of this attack has been described as <strong>"galactic"</strong>.</p>
      </div>
    </div>
  </div>

  <div class="timeline__group">
    <span class="timeline__date">Dec 1</span>
    <div class="timeline__events">
      <div class="timeline__card">
        <p>Multiple sources, including the Cloudflare Blog, analyze the Anthropic papers and calm the spirits, explaining that there's nothing to worry about.</p>
      </div>
    </div>
  </div>

  <div class="timeline__group">
    <span class="timeline__date">Dec 2</span>
    <div class="timeline__events">
      <div class="timeline__card">
        <p>This is where this whole thing erupted. <a href="https://www.cisa.gov/news-events/news/joint-statement-recent-advances-cryptographic-and-cybersecurity-capabilities">CISA</a>, <a href="https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/joint-statement-from-oncd-nsa-and-cisa-on-recent-advances-in-cryptographic/">NSA</a> and <a href="https://www.whitehouse.gov/briefings-statements/joint-statement-on-recent-advances-in-cryptographic-and-cybersecurity-capabilities/">White House</a> put out a joint statement claiming that "Recently, American SI [Super Intelligence] companies have disclosed discoveries that impact the security of some cryptography currently in use.". This statement leaves <strong>no clue</strong> as to what's actually being impacted.</p>
      </div>
      <div class="timeline__card">
        <p>Speculations start circling about what the breakthrough could be. They mainly rely on the <a href="https://media.defense.gov/2026/Dec/01/2004039413/-1/-1/0/CSA_Immediate_Actions_Push_Toward_PQC.PDF">NSA Advisory</a> released on Dec. 2. The advisory mainly urges everyone to switch to <strong>post-quantum cryptography (PQC)</strong> as soon as possible. Notably, Filippo Valsorda writes a blog article <a href="https://words.filippo.io/nsa-advisory/">breaking down the advisory</a>. The general conclusion was that the exploit must be targeting <strong>256-bit elliptic curves</strong>.</p>
      </div>
      <div class="timeline__card">
        <p>Amazon, Anthropic, Apple, Cloudflare, Google, Meta, Microsoft, OpenAI, and Oracle release a joint statement calling to transition to PQC.</p>
      </div>
    </div>
  </div>

  <div class="timeline__group">
    <span class="timeline__date">Dec 3</span>
    <div class="timeline__events">
      <div class="timeline__card">
        <p>Google Chrome announces that it will <strong>stop trusting TLS cert chains with CA certificates that rely on ECDSA P-256 on March 15 2027</strong>.</p>
      </div>
      <div class="timeline__card">
        <p>Cloudflare announces that it shifted all targets relating to the transition to PQC <strong>way earlier</strong> than originally planned.</p>
      </div>
      <div class="timeline__card">
        <p>The public opinion <strong>shifts to panic</strong> when Matthew Prince, Cloudflare's CEO, posts "Do not ignore this. Do not underestimate it. Yes, we were briefed on something. Yes, it's a big deal. No, we can't give you all the details yet. But it is urgent to move encrypted systems to post-quantum (maybe more appropriately called post-AI) standards." on X. When asked what was affected, he replied "Assume anything that uses RSA or Elliptic Curve cryptography.". When asked if RSA-2048 was broken, he replied "There are things worse than that." (later deleted). On the same day, he <strong>softened his original claim</strong>, saying "We're not doomed, the researchers have been responsible and we have time before any potential techniques are released, but this is no longer a drill.".</p>
      </div>
      <div class="timeline__card">
        <p>Bruce Schneier claims that he "just heard from a reliable source that ECC P-256 was broken". He also explained that, in the world of cryptography, <strong>"broken" doesn't necessarily mean that it can be easily exploited</strong> for practical purposes.</p>
      </div>
      <div class="timeline__card">
        <p>Bitcoin developers release a joint statement making the shift to PQC the <strong>top priority</strong>. This comes after cryptocurrencies dropped significantly in value following the news.</p>
      </div>
    </div>
  </div>

  <div class="timeline__group">
    <span class="timeline__date">Dec 5</span>
    <div class="timeline__events">
      <div class="timeline__card">
        <p>Anthropic and OpenAI release a joint statement claiming that they <strong>independently found weaknesses</strong> in current cryptography while testing unreleased models. They added that "The weaknesses are in the underlying mathematics and have always existed.". They also clarified that <strong>PQC is not affected</strong> and the weaknesses are unrelated to Anthropic's paper on lattice-based cryptography.</p>
      </div>
    </div>
  </div>

  <div class="timeline__group">
    <span class="timeline__date">Dec 7</span>
    <div class="timeline__events">
      <div class="timeline__card">
        <p>The New York Times posts an article revealing that, according to sources familiar with the matter, the attack does indeed target <strong>elliptic curve cryptography</strong>. Anthropic researchers estimate that the attack could cost from <strong>several hundreds of millions to a few billion dollars</strong>, which is not out of reach for state actors.</p>
      </div>
    </div>
  </div>
</div>

## What Is Affected?

According to most sources, the target is **Elliptic Curve Cryptography (ECC)**, particularly the **256-bit variants**. It is currently unknown if this affects only the NIST P-256 special prime/curve structure or all ECC curves (Curve25519/Ed25519 and Bitcoin's secp256k1). The general assumption is that **all curves are vulnerable**. 

### What Is ECC?

The cryptography we use on the internet can be split up into **two broad categories**: 
- **Symmetric Cryptography**: you use the **same key** to encrypt and decrypt something. AES is the most widely used symmetric-key encryption algorithm in the world. This is used for (among others) encrypting data at rest, encrypting data in-transit (TLS, post the key exchange). **This is not affected** by the current situation.
- **Asymmetric Cryptography**: you use **different keys** to encrypt and decrypt something (the private and public key). This is where **ECC** falls into, alongside RSA and Diffie-Hellman. This is used for (among others) key exchange and digital signatures.

### Where Is ECC Used? 

This news became so big because ECC is **so prevalent**. ECC is the **most common form of asymmetric cryptography** used on the internet today, largely replacing RSA and Diffie-Hellman.

This is where the major curves live:  
- **NIST P-256 (secp256r1)**: WebPKI / TLS certificates, Apple/Windows/enterprise PKI, Passkeys/WebAuthn (ES256), government systems.
- **Curve25519 (X25519 / Ed25519)**: TLS 1.3 key exchange, SSH, WireGuard, Signal.
- **secp256k1**: Bitcoin and Ethereum wallet signatures.
- **NIST P-384 / P-521**: High-security government/CNSA suites (192-bit / 256-bit classical security tiers under Pollard's rho).
- **Pairing curves (BLS12-381, BN254)**: Ethereum validator signatures and ZK-SNARK privacy protocols.

### Why Is ECC So Widely used? 
ECC used to be the **gold standard** of (non-quantum safe) cryptography because there was **no known sub-exponential attack** for it (as opposed to RSA or Diffie-Hellman). This offered much better security than its counterparts, allowing for **much smaller keys**. 

### What Supposedly Happened
The most widely believed theory states that a **cube root shortcut** has been found for ECC. What this means is that, for a 256 bit curve, the numbers of operations needed to crack it reduces from **2¹²⁸** (2^(256/2)) to **2⁸⁵** (2^(256/3)). This brings cracking a 256 bit ECC from **"impossible"** to **"possible if you have a very very big budget"**. Apparently, Anthropic estimates that this "very, very big budget" ranges from **hundreds of millions to a few billions** in compute. For comparison, a 384-bit curve like P-384 only drops from **2¹⁹²** to **2¹²⁸**, which is still safe.

This is a **deduction by exclusion**. For the complete version, see [Filippo Valsorda's blog](https://words.filippo.io/nsa-advisory/). The gist of it is that the advisory calls out **EdDSA** (which covers Ed25519) and **elliptic curves other than P-384 or P-521** (catching P-256, Curve25519/X25519, and secp256k1 by exclusion). P-384, P-521, and RSA-3072 are **not** called out for urgent inventory. This also **rules out a quantum breakthrough**, since no flavor of ECC, nor RSA is resistant to quantum attacks. 

### What Are The Implications? 

If the rumors are to be believed, these are the things that would become **theoretically feasible** to do:
- Decrypting historical **TLS 1.2/1.3 traffic**. If your key was negotiated with ECDHE (Elliptic Curve Diffie-Hellman Ephemeral), so before the post-quantum X25519MLKEM768 rolled out, then your traffic could theoretically be decrypted. But **only one connection at a time** since the keys are ephemeral. 
- Decrypting historical **SSH session data** 
- Decrypting historical **VPN data** 
- Perform **man-in-the-middle attacks** by cracking certificate authority private keys.
- Forge **auth tokens** like JWT
- Forging things like **software updates** by cracking hardware roots of trust. 
- Forge **SSH keys**
- Steal **cryptocurrency** by recovering private keys from public keys. 

Keep in mind the cost per key: nobody is burning hundreds of millions to decrypt one random HTTPS session, so the real targets are **high-value static keys** like CA roots, hardware roots of trust, or massive crypto wallets. Some of this stuff can be mitigated by switching algorithms (with some difficulty), but for others it's **way trickier**, such as **hardware roots of trust**. 

### In Short: How ECC Works 
This is just the intuition behind how ECC works: you have an elliptic curve equation like y² = x³ + ax + b (mod p), where p is a very large prime. To add two points, draw a line between them and your result is the point where the line intersects the curve (flipped across the x-axis). This results in a large amount of **seemingly random points**. Conveniently, this can be used very easily instead of a standard finite-field diffie-hellman. 
If you want to learn more about this, I recommend Computerphile's [video](https://www.youtube.com/watch?v=NF1pwjL9-DE&t=66s) on the topic.
## What Should You Do?
You should **not outright panic**, since in the very short term you're probably safe. 
First and foremost, you should make sure that you **support the latest security standards**. If certificate authorities start using post-quantum algorithms, you should support that. 
Then just **audit all of your keys, signatures and certificates** and make sure to **switch to post-quantum ones** if possible. That may be easier said than done, as a ML-DSA signature is **significantly larger** than a ECC signature. In the short term, you could try to **switch to larger curves**, for example ES384 as opposed to ES256.


## Some Takeaways

There's **no need to panic YET**. If rumors are to be believed, then **extremely expensive attacks** (hundreds of millions to a few billions) can be performed against a **single target**. If we are to be hopeful, everything that matters will be migrated to post-quantum cryptography before this vulnerability is disclosed. 

But this speaks volumes to the very interesting times we are living right now. We'll probably see **more of these kinds of security scares** in the following 2-3 years before we enter a relative period of stability.
