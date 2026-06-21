# Contributing to Meta Lead Ads PoC

This is a proof-of-concept project for demonstration purposes. It's not accepting contributions as it's part of a hiring assignment.

## However, if you want to fork and extend:

### Local Development

```bash
# Setup
npm install

# Backend
cd backend && npm run dev

# Mobile (in separate terminal)
cd mobile && npm start
```

### Code Style

- Use prettier for formatting: `npm run format`
- Follow ESLint rules: `npm run lint`
- Write tests for new features: `npm test`

### Commit Message Format

```
type(scope): subject

body

footer
```

Examples:

- `feat(webhook): add retry logic for Graph API`
- `fix(mobile): fix WebSocket reconnection`
- `docs(setup): add macOS specific instructions`

### Pull Request Process

1. Fork the repository
2. Create feature branch: `git checkout -b feature/your-feature`
3. Commit changes: `git commit -am 'feat: add feature'`
4. Push to branch: `git push origin feature/your-feature`
5. Open Pull Request with description

## Development Workflow

1. Create branch from main
2. Make changes
3. Run tests: `npm test`
4. Update documentation
5. Submit PR

## Testing

```bash
# Backend tests
cd backend && npm test

# Mobile tests
cd mobile && npm test

# Both
npm run test:all
```

## Reporting Issues

If you find issues:

1. Check existing issues first
2. Provide minimal reproduction
3. Include environment details (OS, Node version, etc.)

## Code of Conduct

- Be respectful
- Provide constructive feedback
- Help others learn

---

**Note:** This project is primarily a hiring PoC. Most changes should be forked into your own repository for your own hiring purposes.
