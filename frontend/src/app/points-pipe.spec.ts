import { PointsPipe } from './points-pipe';

describe('PointsPipe', () => {
  const pipe = new PointsPipe();

  it('should show the points won', () => {
    expect(pipe.transform(950)).toBe('+950 pts');
  });

  it('should add the streak when it is longer than one', () => {
    expect(pipe.transform(1100, 3)).toBe('+1100 pts · série x3');
    expect(pipe.transform(900, 1)).toBe('+900 pts');
  });

  it('should show zero without points', () => {
    expect(pipe.transform(0, 4)).toBe('0 pt');
    expect(pipe.transform(null)).toBe('0 pt');
  });
});
