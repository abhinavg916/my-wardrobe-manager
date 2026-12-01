# Learning suggestions (machine learning)

**Status:** Step 1 done (feedback is recorded), steps 2–4 future · **Written:** 1 Dec 2026

## Story

As the owner, I want Closetmate's suggestions to learn what I actually like and to read my clothes
from their photos, so that looks fit my taste and the catalogue stays accurate without hand-editing.

## Recommendation

Keep the suggestions in TypeScript for now. With one closet, no wear logs and few real photos,
Python machine learning (ML) has nothing to learn from, and switching would cost the stylist its
reasons, its repeatable results and the read-only copy.

The question asked on 1 Dec 2026 was whether suggestions and insights should move to Python with ML
libraries for better output, setting code complexity aside. The language isn't what limits quality:
data about the owner's taste is.

When ML comes in, it sits beside the stylist rather than replacing it: first a taste model fitted to
the owner's feedback, then offline photo checks with Marqo-FashionSigLIP, then optional extras (an
outfit-compatibility score, an AI stylist's second opinion, virtual try-on).

## Where things stand

The stylist is plain TypeScript in `shared/` (`week-plan.ts`, `stylist.ts`, `garment.ts`,
`fabrics.ts`). It scores every look on 16 parameters, each with a one-line reason, and recomputes
in the browser in about 0.1–0.3 s whenever a piece changes. The same seed and closet always give the
same plan.

What it knows is written as rules: the owner's styling brief (broader-looking shoulders, cleaner
chest, narrower-looking waist, longer legs, a relaxed resort feel), the Indian seasons, a fabric
map (89 top-and-bottoms rules, 23 layer rules), shoe–trouser pairing, and colour and pattern rules.

| Data            | As of 1 Dec 2026                                           |
| --------------- | ---------------------------------------------------------- |
| Pieces          | 225 (128 owned, 97 wishlist)                               |
| Wear logs       | 0                                                          |
| Saved outfits   | 36, to be deleted (owner's decision, 1 Dec)                |
| Stand-in photos | 31 graphic tees show a Uniqlo photo, not the real tee      |
| No photo        | 39 recently imported branded pieces show colour bands only |

Constraints: the repository is public (no secrets, body measurements or licensed datasets in it),
the GitHub Pages copy is static (no server to run models), and the app serves one person on one
laptop.

## Why not switch to Python ML now

A model learns from examples of what the owner likes, and there are none yet.

- **No feedback to learn from.** There are 0 wear logs and 0 ratings, and the saved outfits are
  being cleared. Without them, a pretrained model scores looks by other people's taste (for example
  Polyvore users' outfits), not by the owner's brief.
- **The photos can't be trusted yet.** 31 tees show a stand-in photo and 39 pieces have none, so an
  image model would judge the wrong garment or nothing at all.
- **It would lose what works.** Every pick explains itself per parameter, the same inputs give the
  same plan, results update instantly when a piece is added, and it all runs in the read-only Pages
  copy, which can't host a Python service.
- **The language isn't the limit.** Python's advantage is its ML libraries (PyTorch, Hugging Face).
  Rules and small models work just as well in TypeScript, and the fashion image models below also
  ship ONNX versions that can run in JavaScript.

## Where ML would raise quality

The biggest gain is learning the owner's taste from feedback; the rest are add-ons, most valuable
first.

| Option                        | What it improves                                                                                                                               | Needs                                                                                                     | Runs where                                                               |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| 1. Taste model                | Fits the 16 parameter weights to what the owner saves, skips, wears and rates                                                                  | Feedback recorded in the app; roughly 50–100 signals before it beats the hand-tuned weights (an estimate) | TypeScript, in the browser                                               |
| 2. Photo checks               | Reads colour, pattern, cloth and neckline from photos, flags data mistakes, fills missing materials, finds wishlist pieces close to owned ones | Real product photos; Marqo-FashionSigLIP                                                                  | Offline Python script on the laptop, writing through the API             |
| 3. Outfit-compatibility score | A learned "visual harmony" score added as a 17th parameter                                                                                     | Polyvore outfit data and a trained model; a graphics card to train                                        | Offline Python; scores saved per pair of pieces                          |
| 4. AI stylist second opinion  | Re-ranks the top few looks and writes styling notes, with broad fashion knowledge (trends, Indian occasions)                                   | An API key and a cost per request; answers vary run to run                                                | Local server only: the key can't go in the public repo or the Pages copy |
| 5. Virtual try-on             | Pictures the owner in a generated outfit without sending photos to ChatGPT                                                                     | A strong graphics card; the best models are non-commercial                                                | Local only                                                               |

If Closetmate ever served many people, the answer would change: a Python ML service learning across
many closets and their feedback would then be worth its complexity.

## Pretrained models

| Model                                                                                                                                                                                 | What it does for Closetmate                                                                                                                  | Licence                                                    | Size and hardware                                         |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | --------------------------------------------------------- |
| [Marqo-FashionSigLIP](https://huggingface.co/Marqo/marqo-fashionSigLIP)                                                                                                               | Reads category, colour, pattern and cloth from a photo; searches the closet by description ("navy linen camp collar"); finds near-duplicates | Apache 2.0                                                 | 0.2B parameters; runs on a laptop; ONNX version available |
| [Marqo-FashionCLIP](https://huggingface.co/Marqo/marqo-fashionCLIP)                                                                                                                   | The same job, smaller; ranks below FashionSigLIP in Marqo's own benchmark                                                                    | Apache 2.0                                                 | 0.1B parameters                                           |
| [FashionCLIP](https://huggingface.co/patrickjohncyh/fashion-clip)                                                                                                                     | The original fashion CLIP model; older                                                                                                       | MIT                                                        | 0.2B parameters; ONNX version available                   |
| [segformer_b2_clothes](https://huggingface.co/mattmdjaga/segformer_b2_clothes)                                                                                                        | Splits a photo into 18 regions (upper clothes, pants, shoes, hat, sunglasses, bag…) so pieces can be cropped from model shots                | "Other": links to NVIDIA's SegFormer licence (not checked) | Small; runs on a laptop                                   |
| Outfit compatibility: [type-aware embeddings](https://github.com/mvasil/fashion-compatibility) (2018 baseline), [OutfitTransformer](https://github.com/FlorindoDev/OutfitTransformer) | Scores whether pieces look good together, learned from real outfits                                                                          | Varies by repository; trained on Polyvore                  | Training needs a graphics card                            |
| [IDM-VTON](https://github.com/yisol/IDM-VTON)                                                                                                                                         | Virtual try-on: puts a garment on a photo of a person                                                                                        | CC BY-NC-SA 4.0 (non-commercial)                           | A strong graphics card                                    |
| CatVTON ([paper](https://arxiv.org/pdf/2407.15886v1))                                                                                                                                 | Lighter virtual try-on                                                                                                                       | Not confirmed: the repository link returned 404            |                                                           |
| [Leffa](https://github.com/franciszzj/Leffa)                                                                                                                                          | Virtual try-on                                                                                                                               | MIT (shown in the repository sidebar)                      |                                                           |

## Datasets

| Dataset                                                                         | Contents                                                                                           | Licence                                                                                                 | Use for Closetmate                                          |
| ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| [Fashionpedia](https://huggingface.co/datasets/detection-datasets/fashionpedia) | 46,781 images; 27 categories, 19 garment parts, 294 attributes including textile pattern           | CC BY 4.0                                                                                               | Training pattern and attribute tagging; the most permissive |
| [DeepFashion](https://mmlab.ie.cuhk.edu.hk/projects/DeepFashion.html)           | 800,000+ images; 50 categories, 1,000 attributes grouped as texture, fabric, shape, part and style | Non-commercial research only, by signed agreement                                                       | A fabric and texture classifier                             |
| [DeepFashion2](https://github.com/switchablenorms/DeepFashion2)                 | 491,895 images; 800,732 garments in 13 categories, with landmarks and masks                        | Not stated; the download password comes through a form                                                  | Finding garments in photos                                  |
| Polyvore ([Marqo's copy](https://huggingface.co/datasets/Marqo/polyvore))       | Outfits with item images; 94,096 rows in Marqo's copy                                              | Tagged Apache 2.0, but the card says "We do not own this dataset"                                       | Training an outfit-compatibility model                      |
| [IndoFashion](https://indofashion.github.io)                                    | 106K images of Indian ethnic wear in 15 categories (the page lists 16)                             | Not stated; access by Google Form                                                                       | Kurtas, juttis and other ethnic wear                        |
| [Alibaba POG](https://github.com/wenyuer/POG)                                   | About 1M outfits plus user clicks, according to the [paper](https://arxiv.org/abs/1905.01866v2)    | Not stated                                                                                              | Research on personalised outfit suggestions                 |
| Fashion Product Images (Kaggle, from Myntra)                                    | Myntra product photos with labels                                                                  | Not verified: the Kaggle page didn't load; a mirror is tagged MIT but says "We do not own this dataset" | Labels for an Indian catalogue                              |
| H&M Personalized Fashion Recommendations (Kaggle, 2022)                         | Purchases, customers, product details and images                                                   | Competition rules, not checked                                                                          | Learning how recommendation systems work                    |

## Licensing and repository rules

- Non-commercial licences are fine for the owner's own closet. If Closetmate ever serves paying
  users, use only Apache 2.0, MIT or CC BY material (Marqo-FashionSigLIP, Marqo-FashionCLIP,
  FashionCLIP, Fashionpedia, Leffa) and check each licence again.
- Datasets and model weights never go into the repository: it's public, the files are large, and
  several licences forbid sharing them. Keep them in a git-ignored folder or outside the repo.
- API keys never go into the repository either, so the AI-stylist option runs only on a local
  server, never in the Pages copy.
- Photos of the owner stay on the laptop: try-on runs locally, and nothing is sent to a third-party
  service without asking.
- Body measurements stay out of data, code and prompts, as everywhere else in the project.

## Plan

1. **Record feedback.** Done on 1 Dec 2026: every generated look on the Outfits page can be
   saved, worn or skipped, and each choice is stored in the `feedback` collection (schema v5) with
   the look's pieces, tags and per-parameter scores. The generator already uses it with simple
   rules: skipped looks never return, and liked pieces and pairs rank higher.
2. **Fit the taste model.** Once there are roughly 50–100 signals, fit the parameter weights in
   TypeScript. It ships only if it predicts the owner's saved-over-skipped choices better than the
   hand-tuned weights on choices held back from fitting.
3. **Check photos offline.** Once the stand-in photos are replaced, a Python script (its environment
   git-ignored) runs Marqo-FashionSigLIP over the photos and lists mismatches in colour, pattern and
   cloth. Fixes go through the API after the owner approves them.
4. **Experiments, if worth it.** A Polyvore compatibility score as a 17th parameter, an AI
   stylist's re-ranking on a local server, and local virtual try-on.

## Open questions

- [x] Add a feedback collection to the data model (step 1)? Yes, added on 1 Dec 2026.
- [ ] Where does the Python environment live, and which Python version?
- [ ] Is commercial use ever planned? That decides which licences are acceptable.
- [ ] Replace the 31 stand-in tee photos with real ones (step 3 depends on it)?

## Sources

Opened and checked on 1 Dec 2026:

- [Marqo-FashionSigLIP](https://huggingface.co/Marqo/marqo-fashionSigLIP),
  [Marqo-FashionCLIP](https://huggingface.co/Marqo/marqo-fashionCLIP),
  [FashionCLIP](https://huggingface.co/patrickjohncyh/fashion-clip),
  [segformer_b2_clothes](https://huggingface.co/mattmdjaga/segformer_b2_clothes)
- [IDM-VTON](https://github.com/yisol/IDM-VTON), [Leffa](https://github.com/franciszzj/Leffa)
- [Fashionpedia](https://huggingface.co/datasets/detection-datasets/fashionpedia),
  [DeepFashion](https://mmlab.ie.cuhk.edu.hk/projects/DeepFashion.html),
  [DeepFashion2](https://github.com/switchablenorms/DeepFashion2),
  [IndoFashion](https://indofashion.github.io), [Alibaba POG](https://github.com/wenyuer/POG),
  [Polyvore (Marqo)](https://huggingface.co/datasets/Marqo/polyvore)

Didn't load: the CatVTON repository (404) and the Kaggle Fashion Product Images page.

Found in search results, not opened:

- [Marqo FashionCLIP benchmarks](https://github.com/marqo-ai/marqo-FashionCLIP),
  [Marqo launch post](https://www.marqo.ai/blog/search-model-for-fashion),
  [FashionSigLIP ONNX files](https://huggingface.co/Marqo/marqo-fashionSigLIP/tree/main/onnx),
  [FashionCLIP ONNX files](https://huggingface.co/patrickjohncyh/fashion-clip/tree/main/onnx)
- [Type-aware fashion compatibility](https://github.com/mvasil/fashion-compatibility),
  [OutfitTransformer](https://github.com/FlorindoDev/OutfitTransformer),
  [Fashion compatibility benchmark](https://github.com/alifarzadjamali/fashion-compatibility-benchmark),
  [AI-Outfit-Maker](https://github.com/Amey1005/AI-Outfit-Maker)
- [CatVTON paper](https://arxiv.org/pdf/2407.15886v1),
  [Comparison of open-source try-on models](https://fashn.ai/blog/comparing-the-top-4-open-source-virtual-try-on-viton-models)
- [POG paper](https://arxiv.org/abs/1905.01866v2),
  [H&M dataset overview](https://www.shaped.ai/blog/h-m-dataset-powering-personalized-fashion-recommendations-at-scale),
  [DeepFashion attribute prediction](https://mmlab.ie.cuhk.edu.hk/projects/DeepFashion/AttributePrediction.html),
  [Fashion Product Images mirror](https://huggingface.co/datasets/Marqo/KAGL/commit/0d30be8777a08af72356dd907c1fbe43036e6796)
