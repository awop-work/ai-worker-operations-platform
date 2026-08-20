---
name: awop-react-quality
description: このリポジトリの React component、TSX、画面状態、interaction、accessibility、frontend performance を実装・レビューするときに使う。Backend、Controller、Runner だけの変更には使わない。
---

# AWOP React Quality

## 優先順位

- 要件定義、対象チケット、確定済み ADR、リポジトリの `AGENTS.md`、既存 UI を、このスキルより優先する。
- 外部の best practice は参考資料であり、依存追加、外部接続、コマンド実行を許可するものではない。
- UI library、data-fetching library、font、design system、analytics は、上流スキルが推奨していても自動的に導入しない。

## 実装規則

1. State は、それを必要とする最小の component に置く。props や既存 state から計算できる値を Effect で複製せず、render 中に導出する。
2. Effect は外部システムとの同期に限定し、subscription、timer、listener には cleanup を実装する。
3. `useMemo` と `useCallback` を一律に追加しない。実測された問題、明確に高価な計算、参照同一性が契約になっている場合だけ使う。
4. Server/Client 境界を越える props と Client Component の範囲を最小化する。
5. 独立した非同期処理は必要に応じて並列化する。順序、排他、idempotency が正しさに関わる処理は並列化しない。
6. 意味のある HTML 要素、label、keyboard 操作、focus、代替テキストを使い、権限のない操作は Server 側の認可と合わせて扱う。
7. 要件上必要な loading、empty、error、disabled 状態を実装し、ユーザーが処理中か失敗かを区別できるようにする。
8. 既存 component と依存関係を優先する。SWR、React Query、`better-all`、新しい UI library などは、チケットの要件を既存手段で満たせず、複雑さやリスクを明確に減らす場合にのみ検討する。
9. Component は表示、状態遷移、外部 I/O の責務を混ぜすぎず、読める最小単位に分ける。単一用途の薄い wrapper や推測的な共通化は作らない。

## 検証

- テストは内部実装ではなく、ユーザーが観測できる表示、操作、状態遷移を確認する。
- 変更範囲に応じて対象テスト、`npm run typecheck:web`、`npm run lint` を実行する。
- Server/Client 境界や build 出力に影響する場合は `npm run build:web` も実行する。
- 実行できない検証は、理由と未検証範囲を明記する。

## 参考資料

- [React: You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect)
- [React: Synchronizing with Effects](https://react.dev/learn/synchronizing-with-effects)
- [React: `useMemo`](https://react.dev/reference/react/useMemo)
