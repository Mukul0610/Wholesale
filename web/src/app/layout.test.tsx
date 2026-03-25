import React from 'react';
import { describe, it, expect } from 'vitest';
import RootLayout, { metadata } from './layout';

describe('app layout', () => {
  it('exports metadata', () => {
    expect(metadata.title).toContain('WholesaleHub');
    expect(metadata.description).toContain('wholesale');
  });

  it('wraps children in html/body', () => {
    const element = RootLayout({ children: <div id="child">Hello</div> });
    const root = element as React.ReactElement<{ children: React.ReactElement }>;
    expect(root.type).toBe('html');
    const body = root.props.children as React.ReactElement<{ children: React.ReactElement<{ id: string }> }>;
    expect(body.type).toBe('body');
    expect(body.props.children.props.id).toBe('child');
  });
});
