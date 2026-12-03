# AWOP-10-35-C3: Web CI compiler invocation and diagnostic ownership

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：Originalplan1-F/5 and AWOP-10-35 measured CI preparation with preserved diagnostics/UI/API/Nextbuild
- 対応AC：該当なし（利用者依頼）
- 依存：Current C9/C10 source frozen, installed Node/TS/deps. No external prerequisite or C0formalacceptance dependency

## 目的

Remove the unnecessary npm executable wrapper while preserving the two compiler programs that enforce distinct import/JSX contracts. The earlier proposed one-program implementation is not adopted; it requires unrelated fixture/product changes or loses existing diagnostics. This is a measured invocation improvement plus explicit diagnostic ownership, not a claimed compiler-count reduction.

## Write Scope

- `web:.github/workflows/ci.yml` only the second TypeScript command

## 対象

- [ ] Use the already-installed TypeScript executable directly in CI.
- [ ] Preserve diagnostic/emitted/test-collection ownership and measure comparable old/new preparation.

## 対象外

Test/fixture/product/tsconfig/package/lockfile changes; removal or addition of type-error suppressions; cast/dynamic-import workarounds; dependency install/pin changes; browser/server policy redesign.

## 受け入れ条件

- [x] Keep both existing diagnostic owners: NodeNext test program and Bundler/JSX render program, unchanged roots/options/test bodies/directives/loaders. Current owned probes demonstrate a forced union is not behavior-neutral. Change only the second CI compiler invocation from npx tsc to node node_modules/typescript/bin/tsc; preserve all jobs/conditions/checknames/guards/dependency/SSH cleanup. State honestly that compiler programs remain2, not claim2to1.
- [x] Coordinator measures3alternating old/new clean-output preparation pairs on the same final Source/Node24.22.1/npm/dependencies/cache conditions, recording wall/user/system CPU and exact emitted hashes plus15root/52nested test manifests. No installation/download/network or stale output reliance. Record measured effect even if negligible, no invented speedup. Preserve existing NodeNext diagnostics and UI runtime collection.
- [x] Coordinator runs final integrated npm run check and existing nested UI/API collection on current C9/C10/C3 inputs: production lint/typecheck/root tests/Next build and all52nested files, nonempty/zero fail or mandatoryskip. Independent source review confirms one-command change and reasoned preservation of distinct programs, foreignNode/C9/C10 changes retained. Node harness does not attest browser hydration/focus; hosted pipeline remains separate.

## Current decision evidence

Root refreshed the owned-source probes after C9/C10 on source fingerprint73a7f44cad07448268ab923de56900b8efcf62e1d295b7cd679f8f6d1e820d71. Bundler union produces164TS2345 and20unused JSX directives. NodeNext+JSX union additionally exposes68TS2835 extension errors and15TS2307 resolution failures plus downstream typing errors in product UI, which deliberately uses the existing Bundler contract. Retaining the original programs preserves their diagnostics without broad unrelated source/fixture edits. A generic render-helper fix alone was previously insufficient. No source was changed by probes.

## 検証と分担

Worker reads complete workflow/configs/loaders and current formal decision, performs exact one-line edit, verifies installed executable resolution and unchanged compiler roots/collection/guards, and diffchecks. YAML invocation-only change needs no newtest. Root owns controlled3pair measurement, final integrated check/nested/build and independent review; Worker may report completed localimplementation with these pending and neverclaim overall acceptance. Use existing dependencies and owned temporary output only. No install/download/external connection/branch/commit/push. Do not run repeated fullsuites for this local edit.

## Coordinator測定・統合検証

Node24.22.1、npm11.19.1、同じ最終Source `d2f14f4678f57a29478e92c533ed459bb1e30b91f3747caa0307af83e2d08084`と既存依存を使用。専用HOME、offline npm cache、各回のdist-test削除、旧→新を3回交互に実行した。2つのCompiler programは維持。OS page cacheは制御していない。

|方式|wall秒（3回）|user CPU秒（3回）|system CPU秒（3回）|
|---|---|---|---|
|旧npx|12.06 / 10.24 / 10.97|19.01 / 18.05 / 18.37|1.18 / 0.86 / 0.89|
|新direct Node|9.80 / 9.86 / 14.36|17.85 / 17.82 / 18.94|0.75 / 0.74 / 0.95|

平均wallは旧11.09秒、新11.34秒。新方式の3回目にwall増加があり、安定した時間短縮は確認できない。全6回で生成ファイルのパスと内容SHA集約 `5a83b350ae7eecfe628fa69dccceb9f6d8dae27721ae153a362383db22cb9dde` が一致し、root15ファイル・nested52ファイルを維持した。Hosted CIの短縮率へ換算しない。

同じSourceでRootのLint・型検査・root103テスト・Next webpack build、追加render compilerとnested553テストが成功。すべてfail/skip/cancel/todoは0。Node harnessは実Browserのhydration/focusを保証しない。独立Sourceレビューは別途実施する。

## 2026-11-18の受け入れ

現行差分、受け入れ条件、検証結果と独立レビューを照合し、Coordinator が受け入れた。[Coordinatorの現行受け入れ記録](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35/20261118T080535Z-coordinator-acceptance.md)

3組の比較時点では nested 52ファイル。現行入力では後続テスト1ファイルを含む53ファイル701件と、root 140件が成功した。
