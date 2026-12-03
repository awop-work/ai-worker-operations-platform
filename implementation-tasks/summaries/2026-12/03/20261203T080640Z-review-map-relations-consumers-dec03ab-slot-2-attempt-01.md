# review-map-relations-consumers-dec03ab 実行Summary

- Task: review-map-relations-consumers-dec03ab
- Worker: slot-2
- Attempt: d0dbcdfd-9663-4d04-be80-051eebeff608
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T08:06:40.226Z

## 実行結果

旧26d9455とRust 81a55d6の固定版を読み、relations.tsの5つの実行時exportと主な保存入口を照合した。段階判定と失効保存は区別できたが、全呼出経路と関係検証の保存時の同等性は確認し切れていない。

## 変更Path

- なし

## 検証

- git rev-parse --verify 26d9455; git rev-parse --verify 81a55d6: 両固定コミットを確認。関係の段階9組・理由4組の既存試験は再実行していない。
- git grep / git show: 指定された旧・Rust固定版の実装、呼出元、既存試験を読み取りで照合。

## Findings

- 報告（未検証）: 【段階】旧汎用判定は src/control-server/persistence/map-constraints/relations.ts:333–353。analysis/task-impact.ts:299–326が包むが、transitionTaskImpactPhaseのsrc内呼出元は見つからなかった。既存資料 docs/migrations/rust/2026-11-30-parity/saved-impact-handover.md:49は9組中、同一段階3組と隣接前進2組を受理し、残り4組を拒否と記録する。既存統合試験 tests/integration/awop-08-01-map-integrity/negative-cases.ts:178–182はPLANNED→BASELINE拒否とPLANNED→VERIFIED受理を期待する。
- 報告（未検証）: 【段階の保存】Rustの通常保存は runner_workflow_impact_review.rs:190–216でPLANNED→VERIFIED、map_incremental_application_write.rs:115–130でVERIFIEDまたはBASELINE→BASELINEを条件付き更新する。runner_workflow_impact_invalidation.rs:19–29,46–67はVERIFIED→PLANNEDに戻し証跡を失効させる。既存資料の同:51は旧通常失効処理にも同じ後退があると記録する。汎用判定が後退を拒むことは、この別の失効経路との差を意味しない。Rust保存入口で旧9組を任意入力として比較した証拠はなく、全組の同等性は未確認。
- 報告（未検証）: 【変更理由】旧 validateMapUpdateCause は relations.ts:313–325でCHANGE_SETと有効なIDのみを受理する。src内に直接呼出元は見つからず、単独利用は tests/integration/awop-08-01-map-integrity/negative-cases.ts:170–177,310–324。既存資料 saved-impact-handover.md:49はCHANGE_SET受理、EVIDENCE・TASK・OTHER拒否の4組を記録する。Rustの通常経路では runner_workflow_impact_review.rs:190–193がChange Setを保存し、map_incremental_application_write.rs:98–109,221がその適用を扱うが、同じ汎用入力判定の存在や4組の直接比較は未確認。
- 報告（未検証）: 【Edge関係】旧 validateMapEdge は relations.ts:41–123で自己参照、Project・Version・Nodeの一致と任意Evidenceを検査する。src内に直接呼出元は見つからず、単独試験 tests/integration/awop-08-01-map-integrity/assertions.ts:107–133は正常なEdgeを受理し、negative-cases.ts:74–93は別Projectの端点を拒否する。Rustの通常適用は map_incremental_graph.rs:113–114,117–123,172–188で計画を作りEdgeを保存する。各拒否条件が保存入口まで同等かは未確認。
- 報告（未検証）: 【Task Impact関係】旧 validateTaskImpact は relations.ts:127–236でProject、Task、Map Version、Node、Version Nodeと任意Evidenceを検査する。通常利用候補は analysis/task-impact.ts:269–288を介する persistence/task-plan-workflow-impact.ts:92、task-impact-workflow-mapping.ts:306、analysis/incremental-consistency.ts:687。analysis/map-node-lifecycle.ts:315–330にも呼出しがあるが、このexportのsrc内呼出元は見つからなかった。単独試験 tests/unit/awop-08-01-map-constraints.test.ts:209–247は段階・アクセス種別の全組受理と不正値・関係不一致の拒否を期待する。Rustの対応する保存条件全体との同等性は未確認。
- 報告（未検証）: 【Change Set関係】旧 validateMapChangeSet は relations.ts:240–310でProject・Task・基底版と現行版を検査する。analysis/change-set-draft-ingress-policy.ts:137および persistence/map-change-set-draft.ts:212–229が呼び、後者は同ファイル:619,665のメモリ／Prisma保存で使われる。単独試験 assertions.ts:158–168は正常な基底版を受理し、negative-cases.ts:158–169は古い基底版を拒否する。Rust runner_workflow_impact_review.rs:182–193はコンテキストの基底版を使い保存するが、全旧検査の対応は未確認。

## Follow-up

- 未確認のTask Impact・Edge・Change Setについて、旧呼出元から本番compositionまでとRustの入力構築・DB制約までを追跡し、既存試験の期待値ごとに一致・差・未確認を確定する。
